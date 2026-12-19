"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Mail } from "lucide-react";
import { fetchPurchases, type Purchase } from "@/app/purchases/actions";
import {
  cardImage,
  cardPhoto,
  ListingGrid,
  ListingGridSkeleton,
} from "@/components/listing-grid";
import { buttonVariants } from "@/components/ui/button";
import { readMyPurchaseIds } from "@/lib/my-purchases";
import { cn } from "@/lib/utils";

const STATUS: Record<Purchase["status"], { label: string; className: string }> = {
  paid: { label: "Paid", className: "bg-success-soft text-success" },
  refund_due: { label: "Refunding", className: "bg-warning-soft text-warning" },
  refunded: { label: "Refunded", className: "bg-white text-foreground" },
};

function money(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase() }).format(
    cents / 100,
  );
}

export function MyPurchases() {
  const [purchases, setPurchases] = useState<Purchase[] | "loading" | "failed">("loading");

  useEffect(() => {
    let current = true;
    // Always ask: a signed-in buyer has orders even if this browser remembers none.
    fetchPurchases(readMyPurchaseIds()).then(
      (found) => current && setPurchases(found),
      () => current && setPurchases("failed"),
    );
    return () => {
      current = false;
    };
  }, []);

  if (purchases === "loading") return <ListingGridSkeleton />;
  if (purchases === "failed") {
    return (
      <p className="notice-error">
        Your purchases didn&apos;t load. Check your connection and refresh the page.
      </p>
    );
  }
  if (purchases.length === 0) {
    return (
      <div className="box px-6 py-16 text-center">
        <p className="text-xl font-semibold">You haven&apos;t bought anything yet</p>
        <p className="mt-1 text-muted-foreground">
          Things you buy with Buy Now show up here.
        </p>
        <Link href="/" className={buttonVariants({ size: "big", className: "mt-6" })}>
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <>
      <Summary purchases={purchases} />
      <ListingGrid>
        {purchases.map((purchase, index) => (
          <PurchaseCard key={purchase.sessionId} purchase={purchase} priority={index < 5} />
        ))}
      </ListingGrid>
    </>
  );
}

function Summary({ purchases }: { purchases: Purchase[] }) {
  const paid = purchases.filter((purchase) => purchase.status === "paid");
  // Every checkout is in USD, so one total is enough.
  const spent = paid.reduce((sum, purchase) => sum + purchase.amountCents, 0);
  const refunds = purchases.length - paid.length;
  const stats = [
    { label: "Items bought", value: String(paid.length) },
    { label: "Total spent", value: money(spent, "usd") },
    ...(refunds ? [{ label: "Refunded", value: String(refunds) }] : []),
  ];

  return (
    <dl className="mb-8 grid grid-cols-2 gap-3 sm:flex sm:gap-4">
      {stats.map(({ label, value }) => (
        <div key={label} className="box px-5 py-4 sm:min-w-48">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function PurchaseCard({ purchase, priority }: { purchase: Purchase; priority: boolean }) {
  const status = STATUS[purchase.status];
  const date = new Date(purchase.createdAt).toLocaleDateString("en-US", { dateStyle: "medium" });

  return (
    <li className="group relative min-w-0">
      <div className={cardPhoto}>
        {purchase.imageUrl && (
          <Image
            src={purchase.imageUrl}
            alt=""
            fill
            loading={priority ? "eager" : "lazy"}
            sizes="(min-width: 1280px) 270px, (min-width: 640px) 33vw, 50vw"
            className={cn(cardImage, purchase.status !== "paid" && "opacity-60")}
          />
        )}
        <span
          className={cn(
            "absolute top-2.5 left-2.5 rounded-md px-2 py-0.5 text-xs font-semibold shadow-card",
            status.className,
          )}
        >
          {status.label}
        </span>
      </div>
      <div className="pt-2.5">
        <p className="text-base font-semibold tabular-nums">
          {money(purchase.amountCents, purchase.currency)}
        </p>
        {purchase.listingId ? (
          <Link
            href={`/item/${purchase.listingId}`}
            className="mt-0.5 line-clamp-2 text-sm leading-snug break-words text-[#344054] after:absolute after:inset-0 after:rounded-box focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-offset-2 group-hover:underline"
          >
            {purchase.title}
          </Link>
        ) : (
          <p className="mt-0.5 line-clamp-2 text-sm break-words">{purchase.title}</p>
        )}
        <p className="mt-0.5 text-sm text-muted-foreground">Bought {date}</p>
        {purchase.status === "paid" ? (
          <a
            href={`mailto:${encodeURIComponent(purchase.sellerEmail)}`}
            // Above the card's link, which covers the whole card.
            className="relative z-10 -ml-1 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-primary hover:underline"
          >
            <Mail aria-hidden className="size-4" />
            Message seller
          </a>
        ) : (
          <p className="mt-2 text-sm">
            {purchase.status === "refunded" ? "Refunded in full." : "Refund on its way."}{" "}
            Somebody else bought it first.
          </p>
        )}
      </div>
    </li>
  );
}
