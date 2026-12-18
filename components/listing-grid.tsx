import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import type { Listing } from "@/lib/listings";
import { cn } from "@/lib/utils";

export function ListingGrid({ children }: { children: React.ReactNode }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-5 xl:grid-cols-4 2xl:grid-cols-5">
      {children}
    </ul>
  );
}

/** The shared photo frame: square, rounded, the photo zooms a touch on hover. */
export const cardPhoto =
  "relative aspect-square overflow-hidden rounded-box bg-muted ring-1 ring-black/5 ring-inset";
export const cardImage =
  "object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]";

export function ListingCard({ listing, priority }: { listing: Listing; priority: boolean }) {
  return (
    <li className="group relative min-w-0">
      <div className={cardPhoto}>
        <Image
          src={listing.image_url}
          alt=""
          fill
          loading={priority ? "eager" : "lazy"}
          sizes="(min-width: 1280px) 270px, (min-width: 640px) 33vw, 50vw"
          className={cn(cardImage, listing.sold_at && "opacity-60 grayscale-[40%]")}
        />
        {listing.sold_at && (
          <span className="absolute top-2.5 left-2.5 rounded-md bg-foreground/85 px-2 py-0.5 text-xs font-semibold text-white backdrop-blur">
            Sold
          </span>
        )}
      </div>
      <div className="pt-2.5">
        <p className="text-base font-semibold">{formatPrice(listing.price)}</p>
        <Link
          href={`/item/${listing.id}`}
          className="mt-0.5 line-clamp-2 text-sm leading-snug break-words text-[#344054] after:absolute after:inset-0 after:rounded-box focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-offset-2 group-hover:underline"
        >
          {listing.title}
        </Link>
        {listing.location && (
          <p className="mt-0.5 truncate text-sm text-muted-foreground">{listing.location}</p>
        )}
      </div>
    </li>
  );
}

export function ListingGridSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading listings</span>
      <ListingGrid>
        {Array.from({ length: 10 }, (_, index) => (
          <li key={index} className="motion-safe:animate-pulse">
            <div className="aspect-square rounded-box bg-muted" />
            <div className="mt-3 h-4 w-16 rounded bg-muted" />
            <div className="mt-2 h-3.5 w-28 rounded bg-muted" />
          </li>
        ))}
      </ListingGrid>
    </div>
  );
}
