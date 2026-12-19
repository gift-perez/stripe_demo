# Marketplace

A small marketplace in the style of Facebook Marketplace. Anyone can browse by category, search, message a seller and pay by card. Sellers sign in to list things, get paid and see their sales.

Built with Next.js, React, Tailwind CSS, shadcn/ui, Supabase and Stripe Connect. Payments run in Stripe's sandbox, so no real money moves.

## Features

- Sign in with Supabase Auth, using a password or an emailed link. The first sign-in creates the account. A profile page shows your details, Stripe setup, statistics and quick actions
- Create a listing with a photo, title, description, price, category and location, with a live preview. It's listed under your account's email
- Browse every listing, filter by category, and search titles and descriptions
- A page for each listing, with its photo, details and a form to message the seller
- Messages are saved in Supabase and, if email is set up, sent to the seller
- Sending a message also opens a draft to the seller with the message filled in, in Gmail on a computer or the mail app on a phone, so buyers can write from their own address
- Sellers connect a Stripe account from their profile, and their listings get a Buy Now button
- Buyers pay through Stripe Checkout. The seller is paid directly, and the marketplace keeps 10%
- A paid listing is marked Sold and the order is saved
- "Your listings" shows what you've listed, "Sales" shows what you've sold and what you keep, and "Your purchases" shows what you bought while signed in, on any device, plus anything bought as a guest in this browser

## Run it locally

1. Create a project at [supabase.com](https://supabase.com).
2. Open the SQL Editor and run [`supabase/schema.sql`](supabase/schema.sql). It creates the tables, access rules and photo storage.
3. Copy `.env.example` to `.env.local` and fill in your Supabase URL, its public and secret keys, and your Stripe test keys.
4. In Supabase, open Authentication > URL Configuration. Set Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` under Redirect URLs. When you deploy, add your live address's `/auth/callback` too.
5. Under Authentication > Sign In / Providers, turn off Confirm email. Then a new email and password makes an account at once. Read [Known limits](#known-limits) first.
6. Run `npm install`, then `npm run dev`, and open http://localhost:3000.

Supabase's built-in email only reaches members of your Supabase project, and only a few times an hour, so other people need the password option. To email sign-in links to everyone, set up your own SMTP under Authentication > Emails.

## Payments

1. In a [Stripe](https://dashboard.stripe.com/register) sandbox, open More > Connect and click Get started. Keep "Your merchants collect payments directly" selected.
2. Copy the test keys from Developers > API keys into `.env.local`.
3. To test on your computer, install the [Stripe CLI](https://docs.stripe.com/stripe-cli) and run `stripe listen --api-key YOUR_SECRET_KEY --events checkout.session.completed,checkout.session.async_payment_succeeded,account.updated --forward-connect-to localhost:3000/api/stripe/webhook`. Put the `whsec_` secret it prints in `.env.local` as `STRIPE_WEBHOOK_SECRET`, then restart the app.
4. Sign in, open your profile, click Connect with Stripe, and finish onboarding with Stripe's [test data](https://docs.stripe.com/connect/testing).
5. Buy the listing with card 4242 4242 4242 4242, any future expiry date and any CVC.

How a sale works:

- Each payment is a direct charge: it is made on the seller's own Stripe account, with a 10% application fee for the marketplace. Stripe's processing fee also comes out of the seller's share. Change our fee in [`lib/fees.ts`](lib/fees.ts).
- Only Stripe's signed webhook saves an order and marks a listing sold. The success page waits for it.
- If two people pay for the same item, the first gets it and the second is refunded in full.
- Buy Now needs a price from $0.50 to $999,999.99, which is what Stripe accepts.

## Email

To email messages to sellers, add a [Resend](https://resend.com) API key as `RESEND_API_KEY` and a sender as `EMAIL_FROM`. Resend only delivers to your own address until you verify a domain. Without a key, messages are still saved.

## Deploy to Vercel

Import the repository, add the same environment variables, and deploy. The public Supabase ones are read at build time, so redeploy if you change them.

Then register the webhook, using your production address because preview addresses need a login:

```
node --env-file=.env.local scripts/create-webhook.mjs https://your-app.vercel.app
```

Add the secret it prints to Vercel as `STRIPE_WEBHOOK_SECRET` and redeploy. A secret from `stripe listen` only works on your computer.

## How it's kept safe

- Only a signed-in seller can add a listing or upload a photo, and the database only accepts listings under their own email. Visitors can send messages. Nobody can edit or delete either from the site. Only the project owner can read messages, in the Supabase dashboard.
- Each person can read and change only their own profile. Sales pages, with buyers' emails, are built on the server for the signed-in seller.
- Purchases belong to the account that was signed in at checkout, never to an email address, so signing up with someone else's email doesn't show their orders.
- The database fills in who a message goes to from the listing, and accepts up to 20 messages per seller an hour.
- Prices and fees are worked out on the server from the database, never taken from the browser.
- Visitors can't read sellers or orders, or mark anything sold. Only the server can, with the Supabase secret key.
- A payment only counts if it was made on the Stripe account of that listing's seller.
- Photos are resized and converted to JPEG in the browser, which also removes location data.
- The database checks lengths, prices, categories and email addresses, so the limits hold even if someone skips the forms.

## Known limits

- Emails aren't confirmed. This is a choice for the demo, so anyone can try it without waiting for an email. It means someone can sign up, list and connect Stripe under an address that isn't theirs, if it has no account yet. Nobody can sign up over an existing account.
- Listings, Stripe connections and sales go by the account's email. If you delete a seller's account in Supabase, whoever signs up with that email next gets them, including buyers' emails on the Sales page. The same goes for listings made before sign-in was added.
- For real use, set up your own SMTP, turn Confirm email on, and remove accounts made while it was off.

## Moderation

Delete unwanted listings from the Supabase table editor, and their photos from the `listing-images` storage bucket.
