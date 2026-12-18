import { MapPin, Tag } from "lucide-react";
import { categoryName } from "@/lib/categories";

/** The photo beside its details, shared by the listing page and the create preview. */
export function ListingView({
  photo,
  title,
  price,
  listed,
  location,
  category,
  description,
  sellerEmail,
  heading: Heading = "h1",
  children,
}: {
  photo: React.ReactNode;
  title: string;
  price: string;
  listed: string;
  location?: string | null;
  category: string;
  description: string;
  sellerEmail: string;
  heading?: "h1" | "h3";
  children?: React.ReactNode;
}) {
  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(280px,360px)] lg:gap-10">
      <div className="relative aspect-square overflow-hidden rounded-box bg-muted ring-1 ring-black/5 ring-inset md:sticky md:top-24 md:aspect-auto md:h-[min(78vh,820px)]">
        {photo}
      </div>
      <div className="box h-fit min-w-0 p-5 break-words sm:p-6">
        <Heading className="text-2xl leading-tight">{title}</Heading>
        <p className="mt-1 text-2xl font-semibold tracking-tight">{price}</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Listed {listed}
          {location && <> · {location}</>}
        </p>

        <div className="mt-5 flex flex-wrap gap-2 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1">
            <Tag aria-hidden className="size-3.5 text-muted-foreground" />
            {categoryName(category) ?? "Category"}
          </span>
          {location && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1">
              <MapPin aria-hidden className="size-3.5 text-muted-foreground" />
              {location}
            </span>
          )}
        </div>

        <h2 className="mt-6 text-sm font-semibold">Description</h2>
        <p className="mt-1.5 leading-relaxed whitespace-pre-line text-[#344054]">{description}</p>

        <div className="mt-6 border-t pt-5">
          <h2 className="text-sm font-semibold">Seller</h2>
          <p className="mt-1 text-[#344054]">{sellerEmail}</p>
        </div>
        {children}
      </div>
    </div>
  );
}
