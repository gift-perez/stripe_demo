import { Suspense } from "react";
import Link from "next/link";
import {
  ChartNoAxesColumn,
  type LucideIcon,
  Plus,
  ReceiptText,
  ShoppingBag,
  Tag,
  UserRound,
} from "lucide-react";
import { AccountMenu } from "@/components/account-menu";
import { CategoryNav } from "@/components/category-nav";
import { Logo } from "@/components/logo";
import { SearchForm } from "@/components/search-form";
import { TestModeBanner } from "@/components/test-mode-banner";
import { cn } from "@/lib/utils";

export type Section = "browse" | "listings" | "purchases" | "sales" | "profile";

const LINKS: { key: Section; href: string; name: string; icon: LucideIcon }[] = [
  { key: "browse", href: "/", name: "Browse all", icon: ShoppingBag },
  { key: "listings", href: "/your-listings", name: "Your listings", icon: Tag },
  { key: "purchases", href: "/purchases", name: "Your purchases", icon: ReceiptText },
  { key: "sales", href: "/sales", name: "Sales", icon: ChartNoAxesColumn },
  { key: "profile", href: "/profile", name: "Profile", icon: UserRound },
];

/**
 * Every page's frame: a top bar, the Marketplace sidebar and the page beside it.
 * On small screens the sidebar sits above the page, and only the home page
 * shows search and categories there, so other pages don't start halfway down.
 */
export function SiteShell({
  active,
  category,
  search,
  browsing = false,
  children,
}: {
  active?: Section;
  category?: string;
  search?: string;
  browsing?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh">
      <a
        href="#content"
        className="sr-only z-50 rounded-lg bg-white px-4 py-2 font-medium focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <TestModeBanner />
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b bg-white/90 px-4 backdrop-blur-md sm:px-6">
        <Logo />
        <Suspense fallback={<div className="h-10 w-28 rounded-full bg-muted" />}>
          <AccountMenu />
        </Suspense>
      </header>

      <div className="lg:grid lg:grid-cols-[288px_minmax(0,1fr)]">
        <aside className="border-b bg-white px-4 pt-5 pb-4 sm:px-6 lg:sticky lg:top-16 lg:h-[calc(100dvh-4rem)] lg:overflow-y-auto lg:border-r lg:border-b-0 lg:px-4 lg:pb-8">
          <p className="px-2 text-2xl font-bold tracking-tight max-lg:sr-only">Marketplace</p>

          <div className={cn("lg:mt-4", !browsing && "max-lg:hidden")}>
            <SearchForm category={category} search={search} />
          </div>

          <nav aria-label="Marketplace" className={cn("mt-4", !browsing && "max-lg:mt-0")}>
            <ul className="flex gap-1 max-lg:-mx-4 max-lg:overflow-x-auto max-lg:px-4 max-lg:[scrollbar-width:none] sm:max-lg:-mx-6 sm:max-lg:px-6 lg:flex-col lg:gap-0.5">
              {LINKS.map(({ key, href, name, icon: Icon }) => {
                const current = key === active;
                return (
                  <li key={key} className="shrink-0">
                    <Link
                      href={href}
                      aria-current={current ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center gap-3 rounded-xl px-2.5 text-[15px] font-medium text-[#344054] transition-colors hover:bg-muted max-lg:pr-3.5",
                        current && "bg-accent text-accent-foreground hover:bg-accent",
                      )}
                    >
                      <Icon
                        aria-hidden
                        className={cn("size-5 shrink-0 text-muted-foreground", current && "text-primary")}
                      />
                      {name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <Link
            href="/create"
            className="mt-4 flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-foreground shadow-[0_1px_2px_rgb(16_24_40/0.08)] transition-colors hover:bg-[#1257c2] active:translate-y-px max-lg:hidden"
          >
            <Plus aria-hidden className="size-5" strokeWidth={2.5} />
            Create new listing
          </Link>

          <div className={cn("mt-4 lg:mt-6 lg:border-t lg:pt-5", !browsing && "max-lg:hidden")}>
            <CategoryNav active={category} search={search} />
          </div>
        </aside>

        <main id="content" className="min-w-0 px-4 pt-6 pb-24 sm:px-6 lg:px-10 lg:pt-8">
          {children}
        </main>
      </div>

      {/* On phones the main action sits within thumb reach instead of in the sidebar. */}
      <Link
        href="/create"
        aria-label="Create new listing"
        className="fixed right-4 bottom-4 z-30 flex h-14 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground shadow-lift transition-colors hover:bg-[#1257c2] active:translate-y-px lg:hidden"
      >
        <Plus aria-hidden className="size-5" strokeWidth={2.5} />
        Sell
      </Link>
    </div>
  );
}
