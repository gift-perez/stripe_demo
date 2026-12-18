import { supabase } from "./supabase";
import { supabaseBrowser } from "./supabase-browser";

export type Listing = {
  id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  seller_email: string;
  location: string | null;
  image_url: string;
  created_at: string;
  sold_at: string | null;
};

export type NewListing = Omit<Listing, "id" | "created_at" | "sold_at">;

export const MAX_TITLE = 100;
export const MAX_DESCRIPTION = 2000;
export const MAX_PRICE = 99_999_999.99;
export const MAX_LOCATION = 80;
/** For a profile's name. Kept here with the other limits so forms can use it too. */
export const MAX_NAME = 80;
export const MAX_EMAIL = 254;
export const MAX_MESSAGE = 1000;
/** The same shape the database accepts, for the `pattern` attribute and the server. */
export const EMAIL_PATTERN = "[^@\\s]+@[^@\\s]+\\.[^@\\s]+";

const BUCKET = "listing-images";
const COLUMNS =
  "id, title, description, price, category, seller_email, location, image_url, created_at, sold_at";
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function isUuid(value: string) {
  return UUID.test(value);
}

export function client() {
  if (!supabase) throw new Error("Supabase is not configured");
  return supabase;
}

/** Matches a word anywhere in the title or description, taking it literally. */
function containsWord(word: string) {
  const pattern = `%${word.replace(/[\\%_]/g, "\\$&")}%`;
  const quoted = `"${pattern.replace(/[\\"]/g, "\\$&")}"`;
  return `title.ilike.${quoted},description.ilike.${quoted}`;
}

/** Newest first. A listing has to contain every word of the search. */
export async function fetchListings(filter: {
  category?: string;
  search?: string;
  limit: number;
}): Promise<{ listings: Listing[]; hasMore: boolean }> {
  let query = client()
    .from("listings")
    .select(COLUMNS)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(filter.limit + 1);
  if (filter.category) query = query.eq("category", filter.category);
  for (const word of filter.search?.split(/\s+/).filter(Boolean).slice(0, 8) ?? []) {
    query = query.or(containsWord(word));
  }
  const { data, error } = await query;
  if (error) throw error;
  return { listings: data.slice(0, filter.limit), hasMore: data.length > filter.limit };
}

export async function fetchListing(id: string): Promise<Listing | null> {
  if (!isUuid(id)) return null;
  const [listing] = await fetchListingsById([id]);
  return listing ?? null;
}

export async function fetchListingsById(ids: string[]): Promise<Listing[]> {
  const { data, error } = await client()
    .from("listings")
    .select(COLUMNS)
    .in("id", ids)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

/** Everything listed under an email, newest first, whatever its capitals. */
export async function fetchListingsBySeller(email: string): Promise<Listing[]> {
  const { data, error } = await client()
    .from("listings")
    .select(COLUMNS)
    .ilike("seller_email", email.replace(/[\\%_]/g, "\\$&"))
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw error;
  return data;
}

/** Runs in the browser as the signed-in seller, whose email the database checks. */
export async function createListing(listing: NewListing): Promise<string> {
  const { data, error } = await supabaseBrowser()
    .from("listings")
    .insert(listing)
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

/** Uploads a photo and returns its public address. */
export async function uploadPhoto(photo: Blob): Promise<string> {
  const path = `${crypto.randomUUID()}.jpg`;
  const bucket = supabaseBrowser().storage.from(BUCKET);
  const { error } = await bucket.upload(path, photo, { contentType: "image/jpeg" });
  if (error) throw error;
  return bucket.getPublicUrl(path).data.publicUrl;
}
