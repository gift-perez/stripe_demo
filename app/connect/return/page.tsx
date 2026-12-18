import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { sellerById, syncSeller } from "@/lib/sellers";

export const metadata: Metadata = { title: "Stripe account" };

type Props = PageProps<"/connect/return">;

export default function ConnectReturnPage({ searchParams }: Props) {
  return (
    <PageShell>
      <div className="max-w-[60ch]">
        <Suspense fallback={<p role="status">Checking your Stripe account…</p>}>
          <AccountStatus searchParams={searchParams} />
        </Suspense>
      </div>
    </PageShell>
  );
}

/** Stripe sends sellers back whether or not they finished, so this asks it which. */
async function AccountStatus({ searchParams }: Pick<Props, "searchParams">) {
  const { seller: id } = await searchParams;
  const user = await requireUser(`/connect/return${typeof id === "string" ? `?seller=${encodeURIComponent(id)}` : ""}`);
  const found = typeof id === "string" ? await sellerById(id) : null;
  // Only the owner sees their account, so an id in a URL shows nobody else's email.
  const seller = found?.email === user.email ? found : null;

  if (!seller) {
    return (
      <>
        <h1 className="text-2xl sm:text-3xl">We couldn&apos;t find that account</h1>
        <p className="mt-3">Set up payments again from your profile.</p>
        <Link href="/profile#payments" className={buttonVariants({ size: "big", className: "mt-6" })}>
          Go to payment setup
        </Link>
      </>
    );
  }

  if (await syncSeller(seller.stripe_account_id)) {
    return (
      <>
        <h1 className="text-2xl sm:text-3xl">You&apos;re ready to get paid</h1>
        <p className="mt-3 break-words">
          Listings from {seller.email} now have a Buy Now button.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/" className={buttonVariants({ size: "big" })}>
            See all listings
          </Link>
          <Link href="/create" className={buttonVariants({ size: "big", variant: "secondary" })}>
            Create new listing
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <h1 className="text-2xl sm:text-3xl">Stripe needs a bit more</h1>
      <p className="mt-3">
        Your account can&apos;t take payments yet. If you left before the end, carry on from where
        you stopped. If you finished, Stripe may still be checking your details, so refresh this
        page in a minute.
      </p>
      {/* A route handler rather than a page, so a plain link. */}
      <a
        href={`/connect/refresh?seller=${seller.id}`}
        className={buttonVariants({ size: "big", className: "mt-6" })}
      >
        Continue with Stripe
      </a>
    </>
  );
}
