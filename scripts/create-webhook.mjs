// Registers the live site's webhook with Stripe and prints its signing secret,
// which Stripe shows only once. Run it one time:
//   node --env-file=.env.local scripts/create-webhook.mjs https://your-app.vercel.app
import Stripe from "stripe";

const site = process.argv[2];
if (!site?.startsWith("https://")) {
  console.error("Pass your live address, like https://your-app.vercel.app");
  process.exit(1);
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const url = new URL("/api/stripe/webhook", site).href;

const { data } = await stripe.webhookEndpoints.list({ limit: 100 });
if (data.some((endpoint) => endpoint.url === url)) {
  console.error(`${url} is already registered. Delete it in the Stripe Dashboard to start over.`);
  process.exit(1);
}

const endpoint = await stripe.webhookEndpoints.create({
  url,
  // Payments happen on the sellers' accounts, so their events come from there.
  connect: true,
  enabled_events: [
    "checkout.session.completed",
    "checkout.session.async_payment_succeeded",
    "account.updated",
  ],
});
console.log("Signing secret:", endpoint.secret);
