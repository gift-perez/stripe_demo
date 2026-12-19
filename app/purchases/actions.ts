"use server";

import { currentUser } from "@/lib/auth";
import type { OrderStatus } from "@/lib/orders";
import { admin } from "@/lib/supabase-admin";

export type Purchase = {
  sessionId: string;
  listingId: string | null;
  title: string;
  imageUrl: string | null;
  sellerEmail: string;
  amountCents: number;
  currency: string;
  status: OrderStatus;
  createdAt: string;
};

type OrderRow = {
  stripe_session_id: string;
  listing_id: string | null;
  listing_title: string;
  seller_email: string;
  amount_cents: number;
  currency: string;
  status: OrderStatus;
  created_at: string;
};

const SESSION_ID = /^cs_(test|live)_[A-Za-z0-9]{1,200}$/;
const COLUMNS =
  "stripe_session_id, listing_id, listing_title, seller_email, amount_cents, currency, status, created_at";

/**
 * Orders made from the signed-in visitor's account, plus the checkout ids this
 * browser remembered. Never match on email: sign-up doesn't confirm it, so it
 * doesn't prove whose order it is. Knowing a checkout id does, the same as on
 * the success page. Ids that don't look like Stripe's are dropped, and the
 * buyer's email is never sent back.
 */
export async function fetchPurchases(sessionIds: unknown): Promise<Purchase[]> {
  const ids = (Array.isArray(sessionIds) ? sessionIds : [])
    .filter((id): id is string => typeof id === "string" && SESSION_ID.test(id))
    .slice(0, 100);
  const user = await currentUser();

  const queries = [];
  if (ids.length) queries.push(admin().from("orders").select(COLUMNS).in("stripe_session_id", ids));
  if (user) {
    queries.push(
      admin()
        .from("orders")
        .select(COLUMNS)
        .eq("buyer_id", user.id)
        .order("created_at", { ascending: false })
        .limit(500),
    );
  }
  const results = await Promise.all(queries);

  const orders = new Map<string, OrderRow>();
  for (const { data, error } of results) {
    if (error) throw error;
    for (const order of data as OrderRow[]) orders.set(order.stripe_session_id, order);
  }
  const sorted = [...orders.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));

  const listingIds = sorted.flatMap((order) => (order.listing_id ? [order.listing_id] : []));
  const images = new Map<string, string>();
  if (listingIds.length) {
    const { data: listings, error } = await admin()
      .from("listings")
      .select("id, image_url")
      .in("id", listingIds);
    if (error) throw error;
    for (const listing of listings) images.set(listing.id, listing.image_url);
  }

  return sorted.map((order) => ({
    sessionId: order.stripe_session_id,
    listingId: order.listing_id,
    title: order.listing_title,
    imageUrl: (order.listing_id && images.get(order.listing_id)) || null,
    sellerEmail: order.seller_email,
    amountCents: order.amount_cents,
    currency: order.currency,
    status: order.status,
    createdAt: order.created_at,
  }));
}
