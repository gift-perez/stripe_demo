import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CircleAlert, CircleCheck, House, LoaderCircle, ReceiptText, Undo2 } from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { RefreshUntilSaved } from "@/components/refresh-until-saved";
import { RememberPurchase } from "@/components/remember-purchase";
import { buttonVariants } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import { fetchListing } from "@/lib/listings";
import { orderStatus } from "@/lib/orders";
import { sellerByEmail } from "@/lib/sellers";
import { stripe } from "@/lib/stripe";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

type Props = PageProps<"/order/success">;

export default function OrderSuccessPage({ searchParams }: Props) {
  return (
    <PageShell>
      <div className="mx-auto max-w-[34rem] text-center lg:mt-[8vh]">
        <Suspense
          fallback={
            <Heading icon={LoaderCircle} tone="pending" spin>
              Checking your payment…
            </Heading>
          }
        >
          <Order searchParams={searchParams} />
        </Suspense>
        <div className="mt-8 grid gap-3">
          <Link href="/purchases" className={buttonVariants({ size: "big", className: "gap-2" })}>
            <ReceiptText aria-hidden className="size-5" />
            View my purchases
          </Link>
          <Link
            href="/"
            className={buttonVariants({ size: "big", variant: "secondary", className: "gap-2" })}
          >
            <House aria-hidden className="size-5" />
            Continue shopping
          </Link>
        </div>
      </div>
    </PageShell>
  );
}

const TONES = {
  success: "bg-success-soft text-success",
  pending: "bg-accent text-accent-foreground",
  problem: "bg-warning-soft text-warning",
};

function Heading({
  icon: Icon,
  tone,
  spin = false,
  children,
}: {
  icon: typeof CircleCheck;
  tone: keyof typeof TONES;
  spin?: boolean;
  children: React.ReactNode;
}) {
  return (
    <>
      <span className={cn("mx-auto grid size-16 place-items-center rounded-full", TONES[tone])}>
        <Icon aria-hidden className={cn("size-8", spin && "motion-safe:animate-spin")} />
      </span>
      <h1 className="mt-5 text-2xl sm:text-3xl">{children}</h1>
    </>
  );
}

/** The paid checkout behind this page, or null if the address is wrong or it wasn't paid. */
async function paidCheckout(listingId: unknown, sessionId: unknown) {
  if (typeof listingId !== "string" || typeof sessionId !== "string") return null;
  const listing = await fetchListing(listingId);
  const seller = listing && (await sellerByEmail(listing.seller_email));
  if (!seller) return null;
  try {
    const session = await stripe().checkout.sessions.retrieve(
      sessionId,
      {},
      { stripeAccount: seller.stripe_account_id },
    );
    const paid = session.payment_status === "paid" && session.metadata?.listing_id === listing.id;
    return paid ? { listing, session } : null;
  } catch (error) {
    console.error("Could not look up the checkout", error);
    return null;
  }
}

async function Order({ searchParams }: Pick<Props, "searchParams">) {
  const { listing: listingId, session_id: sessionId } = await searchParams;
  const checkout = await paidCheckout(listingId, sessionId);

  if (!checkout) {
    return (
      <>
        <Heading icon={CircleAlert} tone="problem">
          We couldn&apos;t find that payment
        </Heading>
        <p className="mt-3 text-pretty text-muted-foreground">
          If you did pay, Stripe has your receipt and the seller has your order. Refresh this page
          to check again.
        </p>
      </>
    );
  }

  const { listing, session } = checkout;
  const status = await orderStatus(session.id);
  const amount = formatPrice((session.amount_total ?? 0) / 100);

  if (status === "refund_due" || status === "refunded") {
    return (
      <>
        <RememberPurchase sessionId={session.id} />
        <Heading icon={Undo2} tone="problem">
          Somebody else bought it first
        </Heading>
        <p className="mt-3 text-pretty break-words text-muted-foreground">
          {listing.title} sold while you were paying, so{" "}
          {status === "refunded"
            ? `we've refunded your ${amount} in full. It can take a few days to reach your card.`
            : `we're refunding your ${amount} in full.`}
        </p>
        {status === "refund_due" && <RefreshUntilSaved />}
      </>
    );
  }

  return (
    <>
      <RememberPurchase sessionId={session.id} />
      <Heading icon={CircleCheck} tone="success">
        Purchase successful!
      </Heading>
      <p className="mt-2 text-pretty text-muted-foreground">
        Thank you for your purchase. Your payment went through.
      </p>

      <dl className="box mt-6 grid gap-2.5 px-5 py-4 text-left text-sm">
        <Row label="Item">{listing.title}</Row>
        <Row label="Paid">{amount}</Row>
        <Row label="Seller">
          <a href={`mailto:${encodeURIComponent(listing.seller_email)}`} className="underline">
            {listing.seller_email}
          </a>
        </Row>
        <Row label="Order">
          <span className="font-mono text-xs break-all">{session.id}</span>
        </Row>
      </dl>

      {status === "paid" ? (
        <p className="mt-4 text-sm text-pretty">
          Write to the seller to arrange collection or delivery.
        </p>
      ) : (
        <>
          <p role="status" className="notice mt-4">
            Saving your order. This page updates by itself.
          </p>
          <RefreshUntilSaved />
        </>
      )}
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[5rem_1fr] gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}
