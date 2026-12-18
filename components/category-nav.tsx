import Link from "next/link";
import {
  Armchair,
  Baby,
  Briefcase,
  Car,
  Clapperboard,
  Dog,
  Dumbbell,
  Gift,
  Hammer,
  House,
  KeyRound,
  Laptop,
  type LucideIcon,
  Megaphone,
  Music,
  Palette,
  Puzzle,
  Shirt,
  Sprout,
  Users,
} from "lucide-react";
import { CATEGORIES } from "@/lib/categories";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  vehicles: Car,
  "property-rentals": KeyRound,
  apparel: Shirt,
  classifieds: Megaphone,
  electronics: Laptop,
  entertainment: Clapperboard,
  family: Baby,
  "free-stuff": Gift,
  "garden-outdoor": Sprout,
  hobbies: Palette,
  "home-goods": Armchair,
  "home-improvement": Hammer,
  "home-sales": House,
  "musical-instruments": Music,
  "office-supplies": Briefcase,
  "pet-supplies": Dog,
  "sporting-goods": Dumbbell,
  "toys-games": Puzzle,
  "buy-and-sell-groups": Users,
};

/** A list in the sidebar on wide screens and a scrolling row of tabs on small ones. */
export function CategoryNav({ active, search }: { active?: string; search?: string }) {
  return (
    <nav aria-labelledby="categories">
      <h2
        id="categories"
        className="mb-2 px-2.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase max-lg:sr-only"
      >
        Categories
      </h2>
      <ul className="flex gap-2 max-lg:-mx-4 max-lg:overflow-x-auto max-lg:px-4 max-lg:py-1 max-lg:[scrollbar-width:none] sm:max-lg:-mx-6 sm:max-lg:px-6 lg:flex-col lg:gap-0.5">
        {CATEGORIES.map(({ slug, name }) => {
          const Icon = ICONS[slug] ?? Gift;
          const current = slug === active;
          return (
            <li key={slug} className="shrink-0">
              <Link
                href={{ pathname: "/", query: { category: slug, ...(search && { q: search }) } }}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-xl px-2.5 text-[15px] text-[#344054] transition-colors hover:bg-muted",
                  "max-lg:min-h-10 max-lg:rounded-full max-lg:border max-lg:bg-white max-lg:px-4 max-lg:text-sm max-lg:font-medium",
                  current &&
                    "bg-accent font-medium text-accent-foreground hover:bg-accent max-lg:border-[#c7dafb]",
                )}
              >
                <Icon
                  aria-hidden
                  className={cn(
                    "size-5 shrink-0 text-muted-foreground max-lg:hidden",
                    current && "text-primary",
                  )}
                />
                {name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
