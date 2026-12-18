import type Stripe from "stripe";
import { recordPayment } from "@/lib/orders";
import { syncSeller } from "@/lib/sellers";
import { stripe } from "@/lib/stripe";

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error("STRIPE_WEBHOOK_SECRET is not set");
    return new Response("Webhook is not configured", { status: 500 });
  }

  let event: Stripe.Event;
  try {
    // The signature covers the exact bytes sent, so this has to be the raw text.
    event = stripe().webhooks.constructEvent(
      await request.text(),
      request.headers.get("stripe-signature") ?? "",
      secret,
    );
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  try {
    // Set on events from connected accounts, which are the only ones we act on.
    if (event.account) {
      if (
        event.type === "checkout.session.completed" ||
        // Sent later for payments that don't clear at once, such as some made through Link.
        event.type === "checkout.session.async_payment_succeeded"
      ) {
        await recordPayment(event.data.object, event.account);
      } else if (event.type === "account.updated") {
        // Events can arrive out of order, so this asks Stripe for the current state.
        await syncSeller(event.account);
      }
    }
  } catch (error) {
    console.error(`Could not handle ${event.type} ${event.id}`, error);
    // Anything but a 2xx makes Stripe try again later.
    return new Response("Could not handle the event", { status: 500 });
  }
  return Response.json({ received: true });
}
