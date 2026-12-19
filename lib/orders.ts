import "server-only";
import type Stripe from "stripe";
import { feeCents } from "./fees";
import { isUuid } from "./listings";
import { stripe } from "./stripe";
import { admin } from "./supabase-admin";

export type OrderStatus = "paid" | "refund_due" | "refunded";

export async function orderStatus(sessionId: string): Promise<OrderStatus | null> {
  const { data, error } = await admin()
    .from("orders")
    .select("status")
    .eq("stripe_session_id", sessionId)
    .maybeSingle();
  if (error) throw error;
  return data?.status ?? null;
}

export type Sale = {
  id: string;
  listingId: string | null;
  title: string;
  buyerEmail: string | null;
  amountCents: number;
  feeCents: number;
  currency: string;
  status: OrderStatus;
  createdAt: string;
};

/** Everything sold by an email, newest first. Server only: buyers' emails are private. */
export async function salesFor(sellerEmail: string): Promise<Sale[]> {
  const { data, error } = await admin()
    .from("orders")
    .select(
      "id, listing_id, listing_title, buyer_email, amount_cents, fee_cents, currency, status, created_at",
    )
    .eq("seller_email", sellerEmail.toLowerCase())
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw error;
  return data.map((order) => ({
    id: order.id,
    listingId: order.listing_id,
    title: order.listing_title,
    buyerEmail: order.buyer_email,
    amountCents: order.amount_cents,
    feeCents: order.fee_cents,
    currency: order.currency,
    status: order.status,
    createdAt: order.created_at,
  }));
}

/** What the seller keeps from their paid sales, in cents. Stripe's own fee comes out on top. */
export function earnedCents(sales: Sale[]) {
  return sales
    .filter((sale) => sale.status === "paid")
    .reduce((sum, sale) => sum + sale.amountCents - sale.feeCents, 0);
}

/**
 * Saves the order for a paid checkout and marks the listing sold. If somebody
 * else bought it first, refunds the buyer in full, our fee included.
 * Safe to repeat: Stripe sends an event again whenever this throws.
 */
export async function recordPayment(session: Stripe.Checkout.Session, accountId: string) {
  const listingId = session.metadata?.listing_id;
  // Sellers can take payments of their own that have nothing to do with us.
  if (!listingId || !isUuid(listingId)) return;
  if (session.payment_status !== "paid" || !session.amount_total) return;

  const paymentIntent =
    typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
  if (!paymentIntent) return;

  const { data: status, error } = await admin().rpc("record_order", {
    p_session_id: session.id,
    p_payment_intent_id: paymentIntent,
    p_account_id: accountId,
    p_listing_id: listingId,
    p_buyer_email: session.customer_details?.email ?? null,
    p_amount_cents: session.amount_total,
    p_fee_cents: feeCents(session.amount_total),
    p_currency: session.currency,
  });
  if (error) throw error;
  if (status === "ignored") {
    console.warn("Ignored a payment that isn't for this seller's listing", session.id);
  }
  if (status === "refund_due") {
    await stripe().refunds.create(
      { payment_intent: paymentIntent, refund_application_fee: true },
      { stripeAccount: accountId, idempotencyKey: `refund-${session.id}` },
    );
    await updateOrder(session.id, { status: "refunded" });
  }

  // Last, so a problem here can't hold up a refund.
  const buyerId = session.metadata?.buyer_id;
  if (status !== "ignored" && buyerId && isUuid(buyerId)) {
    await updateOrder(session.id, { buyer_id: buyerId });
  }
}

async function updateOrder(
  sessionId: string,
  values: { status: OrderStatus } | { buyer_id: string },
) {
  const { error } = await admin()
    .from("orders")
    .update(values)
    .eq("stripe_session_id", sessionId);
  if (error) throw error;
}
