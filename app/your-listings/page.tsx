import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AccountPage } from "@/components/account-page";
import { ListingGridSkeleton } from "@/components/listing-grid";
import { MyListings } from "@/components/my-listings";

export const metadata: Metadata = { title: "Your listings", robots: { index: false } };

export default function YourListingsPage() {
  return (
    <AccountPage
      active="listings"
      title="Your listings"
      description={
        <>
          Everything listed under your email.{" "}
          <Link href="/profile" className="underline">
            Set up payments
          </Link>{" "}
          to sell with Buy Now.
        </>
      }
    >
      <Suspense fallback={<ListingGridSkeleton />}>
        <MyListings />
      </Suspense>
    </AccountPage>
  );
}
