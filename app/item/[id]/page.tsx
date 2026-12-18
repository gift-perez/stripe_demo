import { cache, Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { BuyButton } from "@/components/buy-button";
import { ListingView } from "@/components/listing-view";
import { MessageForm } from "@/components/message-form";
import { PageShell } from "@/components/page-shell";
import { isPayable } from "@/lib/fees";
import { formatPrice, timeAgo } from "@/lib/format";
import { fetchListing, type Listing } from "@/lib/listings";
import { sellerByEmail } from "@/lib/sellers";

const getListing = cache(fetchListing);

type Props = PageProps<"/item/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const listing = await getListing((await params).id);
  if (!listing) return { title: "Listing not found" };
  const title = `${listing.title}, ${formatPrice(listing.price)}`;
  const description = listing.description.slice(0, 160);
  return {
    title,
    description,
    openGraph: { title, description, images: [listing.image_url] },
  };
}

export default function ItemPage({ params }: Props) {
  return (
    <PageShell>
      <Suspense fallback={<ItemSkeleton />}>
        <Item params={params} />
      </Suspense>
    </PageShell>
  );
}

/** Whether to offer Buy Now. If that can't be checked, the listing still shows without it. */
async function canBuy(listing: Listing) {
  if (listing.sold_at || !isPayable(listing.price)) return false;
  try {
    return (await sellerByEmail(listing.seller_email))?.charges_enabled ?? false;
  } catch (error) {
    console.error("Could not check whether the seller takes payments", error);
    return false;
  }
}

async function Item({ params }: Pick<Props, "params">) {
  const listing = await getListing((await params).id);
  if (!listing) notFound();
  const buyable = await canBuy(listing);

  return (
    <ListingView
      photo={
        <Image
          src={listing.image_url}
          alt={`Photo of ${listing.title}`}
          fill
          preload
          sizes="(min-width: 1500px) 1090px, (min-width: 768px) 65vw, 100vw"
          className="bg-muted object-contain"
        />
      }
      title={listing.title}
      price={formatPrice(listing.price)}
      listed={timeAgo(listing.created_at)}
      location={listing.location}
      category={listing.category}
      description={listing.description}
      sellerEmail={listing.seller_email}
    >
      {listing.sold_at ? (
        <p className="mt-6 rounded-xl bg-muted px-4 py-3 text-center font-semibold">
          This item has been sold
        </p>
      ) : (
        <>
          {buyable && <BuyButton listingId={listing.id} />}
          <MessageForm
            key={listing.id}
            listingId={listing.id}
            title={listing.title}
            sellerEmail={listing.seller_email}
          />
        </>
      )}
    </ListingView>
  );
}

function ItemSkeleton() {
  return (
    <div
      role="status"
      className="grid gap-6 motion-safe:animate-pulse md:grid-cols-[minmax(0,1fr)_minmax(280px,360px)] lg:gap-10"
    >
      <span className="sr-only">Loading listing</span>
      <div className="aspect-square rounded-box bg-muted md:aspect-auto md:h-[min(78vh,820px)]" />
      <div className="box h-fit p-6">
        <div className="h-7 w-3/4 rounded bg-muted" />
        <div className="mt-3 h-7 w-24 rounded bg-muted" />
        <div className="mt-5 h-4 w-40 rounded bg-muted" />
      </div>
    </div>
  );
}
