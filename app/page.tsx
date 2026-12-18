import { Suspense } from "react";
import Link from "next/link";
import { ListingCard, ListingGrid, ListingGridSkeleton } from "@/components/listing-grid";
import { SiteShell } from "@/components/site-shell";
import { buttonVariants } from "@/components/ui/button";
import { categoryName } from "@/lib/categories";
import { fetchListings } from "@/lib/listings";

const PAGE_SIZE = 40;

type Filter = { category?: string; search?: string; limit: number };

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<Browse filter={{ limit: PAGE_SIZE }} loading />}>
      <FilteredBrowse searchParams={searchParams} />
    </Suspense>
  );
}

async function FilteredBrowse({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { category, q, show } = await searchParams;
  const limit = Math.trunc(Number(show));
  return (
    <Browse
      filter={{
        category: typeof category === "string" && categoryName(category) ? category : undefined,
        search: typeof q === "string" ? q.trim().slice(0, 100) || undefined : undefined,
        limit: limit > PAGE_SIZE ? Math.min(limit, 900) : PAGE_SIZE,
      }}
    />
  );
}

function Browse({ filter, loading = false }: { filter: Filter; loading?: boolean }) {
  const { category, search } = filter;
  const place = category ? categoryName(category) : undefined;
  const heading = search ? `Results for “${search}”` : (place ?? "Today's picks");

  return (
    <SiteShell
      active={category ? undefined : "browse"}
      category={category}
      search={search}
      browsing
    >
      <div className="mb-5">
        <h1 className="text-2xl break-words">{heading}</h1>
        {search && place && <p className="text-muted-foreground">in {place}</p>}
      </div>
      {loading ? (
        <ListingGridSkeleton />
      ) : (
        <Suspense key={`${category}/${search}`} fallback={<ListingGridSkeleton />}>
          <Results filter={filter} />
        </Suspense>
      )}
    </SiteShell>
  );
}

async function Results({ filter }: { filter: Filter }) {
  const { listings, hasMore } = await fetchListings(filter);

  if (listings.length === 0) {
    const filtered = filter.category || filter.search;
    return (
      <div className="box px-6 py-16 text-center">
        <p className="text-xl font-semibold">
          {filter.search ? "Nothing matches that search" : "Nothing for sale here yet"}
        </p>
        <p className="mt-1 text-muted-foreground">
          {filter.search
            ? "Try fewer words, or look in every category."
            : "List something and it shows up here."}
        </p>
        <Link
          href={filtered ? "/" : "/create"}
          className={buttonVariants({ size: "big", className: "mt-6" })}
        >
          {filtered ? "See all listings" : "Create new listing"}
        </Link>
      </div>
    );
  }

  return (
    <>
      <ListingGrid>
        {listings.map((listing, index) => (
          <ListingCard key={listing.id} listing={listing} priority={index < 5} />
        ))}
      </ListingGrid>
      {hasMore && (
        <div className="mt-10 text-center">
          <Link
            href={{
              pathname: "/",
              query: {
                ...(filter.category && { category: filter.category }),
                ...(filter.search && { q: filter.search }),
                show: filter.limit + PAGE_SIZE,
              },
            }}
            scroll={false}
            className={buttonVariants({ size: "big" })}
          >
            Show more
          </Link>
        </div>
      )}
    </>
  );
}
