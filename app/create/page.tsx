import type { Metadata } from "next";
import Link from "next/link";
import { Car, ChevronRight, CircleHelp, House, Layers, Tag } from "lucide-react";
import { PageShell } from "@/components/page-shell";

export const metadata: Metadata = { title: "Create new listing" };

const TYPES = [
  { href: "/create/item", icon: Tag, name: "Item for sale", about: "One thing, with a photo and a price." },
  {
    href: "/create/item?type=multiple",
    icon: Layers,
    name: "Multiple listings",
    about: "Publish several things one after another.",
  },
  { href: "/create/item?type=vehicle", icon: Car, name: "Vehicle for sale", about: "A car, motorbike, van or boat." },
  { href: "/create/item?type=home", icon: House, name: "Home for sale or rent", about: "A house, flat or room." },
];

export default function ChooseTypePage() {
  return (
    <PageShell>
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl sm:text-3xl">Create new listing</h1>
        <p className="mt-1 text-muted-foreground">Choose what you&apos;re listing.</p>

        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {TYPES.map(({ href, icon: Icon, name, about }) => (
            <li key={href}>
              <Link
                href={href}
                className="group box flex h-full items-center gap-4 p-5 transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-input hover:shadow-lift active:translate-y-0"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent text-primary">
                  <Icon aria-hidden className="size-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{name}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{about}</span>
                </span>
                <ChevronRight
                  aria-hidden
                  className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </li>
          ))}
        </ul>

        <Link
          href="/help"
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-primary hover:underline"
        >
          <CircleHelp aria-hidden className="size-4" />
          Seller help
        </Link>
      </div>
    </PageShell>
  );
}
