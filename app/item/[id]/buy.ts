"use server";

import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { feeCents, isPayable, toCents } from "@/lib/fees";
import { fetchListing } from "@/lib/listings";
import { sellerByEmail } from "@/lib/sellers";
import { siteOrigin, stripe } from "@/lib/stripe";

export type BuyResult = { error?: string };

/** Opens Stripe Checkout. Takes only an id, so the price always comes from the database. */
export async function buyNow(listingId: string): Promise<BuyResult> {
  let url: string | null;
  try {
    const listing = await fetchListing(String(listingId));
    if (!listing) return { error: "This listing is no longer available." };
    if (listing.sold_at) return { error: "Somebody just bought this. Refresh the page to see." };

    const seller = await sellerByEmail(listing.seller_email);
    if (!seller?.charges_enabled || !isPayable(listing.price)) {
      return { error: "This listing can't be bought online." };
    }

    const amount = toCents(listing.price);
    const user = await currentUser();
    const origin = await siteOrigin();
    const session = await stripe().checkout.sessions.create(
      {
        mode: "payment",
        // Cards are paid at once. Slower methods would leave the item unsold for days.
        allowed_payment_method_types: ["card"],
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: amount,
              product_data: { name: listing.title, images: [listing.image_url] },
            },
          },
        ],
        // Charge in USD only. Otherwise Checkout may report the total in the buyer's
        // currency, which wouldn't match the USD price and fee saved with the order.
        adaptive_pricing: { enabled: false },
        payment_intent_data: { application_fee_amount: feeCents(amount) },
        // The buyer's account id puts the order in their purchases on any device.
        metadata: { listing_id: listing.id, ...(user && { buyer_id: user.id }) },
        ...(user && { customer_email: user.email }),
        // Stripe's shortest is 30 minutes. The extra one allows for slow requests.
        expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
        success_url: `${origin}/order/success?listing=${listing.id}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/item/${listing.id}`,
      },
      // A direct charge: the payment is made on the seller's own account.
      { stripeAccount: seller.stripe_account_id },
    );
    url = session.url;
  } catch (error) {
    console.error("Could not open Stripe Checkout", error);
    return { error: "Checkout didn't open. Try again in a moment." };
  }
  if (!url) return { error: "Checkout didn't open. Try again in a moment." };
  redirect(url);
}
