import Link from "next/link";
import { ListingCard, ListingGrid } from "@/components/listing-grid";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { fetchListingsBySeller } from "@/lib/listings";

/** The signed-in seller's listings. Reads the session, so it sits behind <Suspense>. */
export async function MyListings() {
  const user = await requireUser("/your-listings");
  const listings = await fetchListingsBySeller(user.email);

  if (listings.length === 0) {
    return (
      <div className="box px-6 py-16 text-center">
        <p className="text-xl font-semibold">You haven&apos;t listed anything yet</p>
        <Link href="/create" className={buttonVariants({ size: "big", className: "mt-6" })}>
          Create new listing
        </Link>
      </div>
    );
  }
  return (
    <ListingGrid>
      {listings.map((listing, index) => (
        <ListingCard key={listing.id} listing={listing} priority={index < 5} />
      ))}
    </ListingGrid>
  );
}
