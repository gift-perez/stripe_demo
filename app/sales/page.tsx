import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { FEE_PERCENT } from "@/lib/fees";
import { earnedCents, type Sale, salesFor } from "@/lib/orders";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Sales", robots: { index: false } };

type Props = PageProps<"/sales">;

const FILTERS = [
  { key: "all", name: "All" },
  { key: "paid", name: "Succeeded" },
  { key: "refunded", name: "Refunded" },
] as const;
type FilterKey = (typeof FILTERS)[number]["key"];

const STATUS: Record<Sale["status"], { label: string; className: string }> = {
  paid: { label: "Succeeded", className: "bg-success-soft text-success" },
  refund_due: { label: "Refunding", className: "bg-warning-soft text-warning" },
  refunded: { label: "Refunded", className: "bg-muted text-muted-foreground" },
};

export default function SalesPage({ searchParams }: Props) {
  return (
    <PageShell active="sales">
      <h1 className="text-2xl sm:text-3xl">Sales</h1>
      <p className="mt-1 mb-6 text-muted-foreground">
        Payments for your listings. Our {FEE_PERCENT}% fee comes out of each one, and Stripe takes
        its own fee from what&apos;s left.
      </p>
      <Suspense fallback={<SalesSkeleton />}>
        <Sales searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

function money(cents: number, currency = "usd") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(cents / 100);
}

function matches(sale: Sale, filter: FilterKey) {
  if (filter === "paid") return sale.status === "paid";
  if (filter === "refunded") return sale.status !== "paid";
  return true;
}

async function Sales({ searchParams }: Pick<Props, "searchParams">) {
  const { status } = await searchParams;
  const filter: FilterKey = FILTERS.some(({ key }) => key === status) ? (status as FilterKey) : "all";
  const user = await requireUser(`/sales${filter === "all" ? "" : `?status=${filter}`}`);
  const sales = await salesFor(user.email);
  const shown = sales.filter((sale) => matches(sale, filter));
  const paid = sales.filter((sale) => sale.status === "paid");

  if (sales.length === 0) {
    return (
      <div className="box px-6 py-16 text-center">
        <p className="text-xl font-semibold">No sales yet</p>
        <p className="mt-1 text-muted-foreground">
          When someone buys one of your listings with Buy Now, it shows up here.
        </p>
        <Link href="/profile#payments" className={buttonVariants({ size: "big", className: "mt-6" })}>
          Check your payment setup
        </Link>
      </div>
    );
  }

  return (
    <>
      <dl className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Total label="Gross sales" value={money(paid.reduce((sum, sale) => sum + sale.amountCents, 0))} />
        <Total label="Our fees" value={money(paid.reduce((sum, sale) => sum + sale.feeCents, 0))} />
        <Total label="You keep" value={money(earnedCents(sales))} strong />
        <Total label="Items sold" value={String(paid.length)} />
      </dl>

      <nav aria-label="Filter sales" className="mb-4 grid grid-cols-3 gap-3">
        {FILTERS.map(({ key, name }) => {
          const current = key === filter;
          const count = sales.filter((sale) => matches(sale, key)).length;
          return (
            <Link
              key={key}
              href={key === "all" ? "/sales" : `/sales?status=${key}`}
              aria-current={current ? "page" : undefined}
              scroll={false}
              className={cn(
                "rounded-xl border bg-white px-4 py-3 shadow-card transition-colors hover:border-input",
                current && "border-primary ring-1 ring-primary hover:border-primary",
              )}
            >
              <span className={cn("block text-sm", current ? "font-medium text-primary" : "text-muted-foreground")}>
                {name}
              </span>
              <span className="mt-0.5 block text-xl font-semibold tabular-nums">{count}</span>
            </Link>
          );
        })}
      </nav>

      {shown.length === 0 ? (
        <p className="box px-6 py-10 text-center text-muted-foreground">Nothing here yet.</p>
      ) : (
        <div className="box overflow-hidden">
          <table className="w-full text-left text-sm max-md:block">
            <thead className="border-b bg-panel text-xs tracking-wide text-muted-foreground uppercase max-md:sr-only">
              <tr>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Item</th>
                <th className="px-4 py-3 font-medium">Buyer</th>
                <th className="px-4 py-3 text-right font-medium">Our fee</th>
                <th className="px-4 py-3 text-right font-medium">You keep</th>
                <th className="px-4 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="max-md:block">
              {shown.map((sale) => (
                <SaleRow key={sale.id} sale={sale} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function SaleRow({ sale }: { sale: Sale }) {
  const status = STATUS[sale.status];
  const kept = sale.status === "paid" ? sale.amountCents - sale.feeCents : 0;
  const date = new Date(sale.createdAt).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <tr className="border-b transition-colors last:border-0 hover:bg-panel max-md:grid max-md:grid-cols-2 max-md:gap-x-3 max-md:gap-y-1 max-md:px-4 max-md:py-3">
      <td className="px-4 py-3 whitespace-nowrap max-md:col-span-2 max-md:p-0">
        <span className="font-semibold">{money(sale.amountCents, sale.currency)}</span>{" "}
        <span className="text-muted-foreground">{sale.currency.toUpperCase()}</span>{" "}
        <span className={cn("ml-1 rounded-full px-2 py-0.5 text-xs font-semibold", status.className)}>
          {status.label}
        </span>
      </td>
      <td className="max-w-64 px-4 py-3 max-md:col-span-2 max-md:max-w-none max-md:p-0">
        {sale.listingId ? (
          <Link href={`/item/${sale.listingId}`} className="line-clamp-1 break-all hover:underline">
            {sale.title}
          </Link>
        ) : (
          <span className="line-clamp-1">{sale.title}</span>
        )}
      </td>
      <td className="max-w-56 px-4 py-3 max-md:col-span-2 max-md:max-w-none max-md:p-0">
        {sale.buyerEmail ? (
          <a href={`mailto:${encodeURIComponent(sale.buyerEmail)}`} className="line-clamp-1 break-all underline">
            {sale.buyerEmail}
          </a>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </td>
      <td className="px-4 py-3 text-right whitespace-nowrap max-md:p-0 max-md:text-left">
        <span className="text-muted-foreground md:hidden">Fee </span>
        {sale.status === "paid" ? money(sale.feeCents, sale.currency) : "—"}
      </td>
      <td className="px-4 py-3 text-right font-semibold whitespace-nowrap max-md:p-0">
        <span className="font-normal text-muted-foreground md:hidden">You keep </span>
        {sale.status === "paid" ? money(kept, sale.currency) : "—"}
      </td>
      <td className="px-4 py-3 whitespace-nowrap text-muted-foreground max-md:col-span-2 max-md:p-0">
        {date}
      </td>
    </tr>
  );
}

function Total({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="box px-5 py-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={cn("mt-1 text-2xl font-semibold tracking-tight tabular-nums", strong && "text-success")}>
        {value}
      </dd>
    </div>
  );
}

function SalesSkeleton() {
  return (
    <div role="status" className="grid gap-3 motion-safe:animate-pulse">
      <span className="sr-only">Loading your sales</span>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="box h-[88px]" />
        ))}
      </div>
      <div className="box h-80" />
    </div>
  );
}
