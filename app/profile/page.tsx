import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  ChartNoAxesColumn,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CreditCard,
  Eye,
  type LucideIcon,
  Package,
  Plus,
  ReceiptText,
  ShoppingBag,
  Tag,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Avatar, initials } from "@/components/account-menu";
import { ConnectForm } from "@/components/connect-form";
import { PageShell } from "@/components/page-shell";
import { ProfileCard } from "@/components/profile-card";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { FEE_PERCENT } from "@/lib/fees";
import { fetchListingsBySeller } from "@/lib/listings";
import { earnedCents, salesFor } from "@/lib/orders";
import { profileFor } from "@/lib/profiles";
import { sellerByEmail, syncSeller } from "@/lib/sellers";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Profile", robots: { index: false } };

export default function ProfilePage() {
  return (
    <PageShell active="profile">
      <Suspense fallback={<ProfileSkeleton />}>
        <Profile />
      </Suspense>
    </PageShell>
  );
}

function usd(cents: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

/** Whether the seller can take payments, asking Stripe again if they were part way through. */
async function sellerStatus(email: string) {
  const seller = await sellerByEmail(email);
  if (!seller) return "none" as const;
  if (seller.charges_enabled) return "ready" as const;
  try {
    return (await syncSeller(seller.stripe_account_id)) ? ("ready" as const) : ("pending" as const);
  } catch (error) {
    console.error("Could not check the Stripe account", error);
    return "pending" as const;
  }
}

async function Profile() {
  const user = await requireUser("/profile");
  const [profile, listings, sales, status] = await Promise.all([
    profileFor(user),
    fetchListingsBySeller(user.email),
    salesFor(user.email),
    sellerStatus(user.email),
  ]);
  const active = listings.filter((listing) => !listing.sold_at).length;
  const memberSince = new Date(user.createdAt).toLocaleDateString("en-US", { dateStyle: "long" });

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="grid content-start gap-5">
        <ProfileCard
          avatar={
            <Avatar
              text={initials(profile.name, user.email)}
              className="size-16 text-2xl sm:size-20 sm:text-3xl"
            />
          }
          name={profile.name}
          location={profile.location}
          email={user.email}
          memberSince={memberSince}
          canSell={status === "ready"}
        />
        <PaymentsCard status={status} />
      </div>

      <div className="grid content-start gap-5 md:grid-cols-2 xl:grid-cols-1">
        <section className="box p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg">
            <TrendingUp aria-hidden className="size-5 text-muted-foreground" />
            Profile statistics
          </h2>
          <dl className="mt-4 grid grid-cols-2 gap-3">
            <Stat icon={Package} label="Total listings" value={listings.length} />
            <Stat icon={Eye} label="Active" value={active} />
            <Stat icon={ReceiptText} label="Sold" value={listings.length - active} />
            <Stat icon={Wallet} label="Earned" value={usd(earnedCents(sales))} />
          </dl>
        </section>

        <section className="box p-2">
          <h2 className="px-3 pt-3 pb-1 text-lg">Quick actions</h2>
          <ul className="grid">
            <QuickAction href="/create" icon={Plus} title="Create new listing" about="Add a new item to sell" />
            <QuickAction href="/your-listings" icon={Tag} title="View my listings" about="See everything you've listed" />
            <QuickAction href="/sales" icon={ChartNoAxesColumn} title="View sales" about="Payments for your listings" />
            <QuickAction href="/purchases" icon={ShoppingBag} title="Your purchases" about="Things you've bought" />
          </ul>
        </section>
      </div>
    </div>
  );
}

function PaymentsCard({ status }: { status: "none" | "pending" | "ready" }) {
  const testMode = process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_");
  return (
    <section id="payments" className="box scroll-mt-24 p-5 sm:p-7">
      <h2 className="flex items-center gap-2 text-lg">
        <CreditCard aria-hidden className="size-5 text-muted-foreground" />
        Stripe payment setup
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Connect a Stripe account to sell your listings with Buy Now.
      </p>

      <div
        className={cn(
          "mt-5 flex gap-3 rounded-xl border px-4 py-3 text-sm",
          status === "ready"
            ? "border-[#abefc6] bg-success-soft text-success"
            : "border-[#f9dbaf] bg-warning-soft text-warning",
        )}
      >
        {status === "ready" ? (
          <CircleCheck aria-hidden className="size-5 shrink-0" />
        ) : (
          <CircleAlert aria-hidden className="size-5 shrink-0" />
        )}
        <p className="leading-5">
          {status === "ready" &&
            `Payments are on. Buyers pay by card and the money goes to your Stripe account, minus our ${FEE_PERCENT}% fee and Stripe's own.`}
          {status === "pending" &&
            "Stripe needs a few more details before you can take payments. Carry on where you left off."}
          {status === "none" &&
            "You need to connect a Stripe account to receive payments for your listings."}
        </p>
      </div>

      <div className="mt-5">
        {status === "ready" ? (
          <div className="flex flex-wrap gap-3">
            <Link href="/sales" className={buttonVariants({ size: "big" })}>
              <ChartNoAxesColumn aria-hidden className="size-5" />
              View sales
            </Link>
            <a
              href={`https://dashboard.stripe.com/${testMode ? "test/" : ""}payments`}
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({ size: "big", variant: "secondary" })}
            >
              Stripe Dashboard
              <ArrowUpRight aria-hidden className="size-5" />
            </a>
          </div>
        ) : (
          <ConnectForm label={status === "pending" ? "Finish Stripe setup" : "Connect with Stripe"} />
        )}
      </div>
    </section>
  );
}

function Stat({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-panel px-4 py-3 ring-1 ring-border ring-inset">
      <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Icon aria-hidden className="size-4" />
        {label}
      </dt>
      <dd className="mt-1 text-xl font-semibold tracking-tight tabular-nums">{value}</dd>
    </div>
  );
}

function QuickAction({
  href,
  icon: Icon,
  title,
  about,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  about: string;
}) {
  return (
    <li>
      <Link
        href={href}
        className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-muted"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-primary">
          <Icon aria-hidden className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{title}</span>
          <span className="block text-sm text-muted-foreground">{about}</span>
        </span>
        <ChevronRight
          aria-hidden
          className="size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5"
        />
      </Link>
    </li>
  );
}

function ProfileSkeleton() {
  return (
    <div role="status" className="grid gap-5 motion-safe:animate-pulse xl:grid-cols-[minmax(0,1fr)_340px]">
      <span className="sr-only">Loading your profile</span>
      <div className="grid content-start gap-5">
        <div className="box h-60" />
        <div className="box h-64" />
      </div>
      <div className="grid content-start gap-5">
        <div className="box h-64" />
        <div className="box h-72" />
      </div>
    </div>
  );
}
