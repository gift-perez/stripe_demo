import "server-only";
import { isUuid } from "./listings";
import { stripe } from "./stripe";
import { admin } from "./supabase-admin";

export type Seller = {
  id: string;
  email: string;
  stripe_account_id: string;
  charges_enabled: boolean;
};

const COLUMNS = "id, email, stripe_account_id, charges_enabled";

async function findSeller(column: "id" | "email", value: string): Promise<Seller | null> {
  const { data, error } = await admin()
    .from("sellers")
    .select(COLUMNS)
    .eq(column, value)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function sellerById(id: string) {
  return isUuid(id) ? findSeller("id", id) : null;
}

export async function sellerByEmail(email: string) {
  return findSeller("email", email.toLowerCase());
}

/**
 * The seller for an email, with a new Stripe account the first time. An account
 * is never swapped for another, so nobody can redirect a connected seller's money.
 */
export async function findOrCreateSeller(email: string): Promise<Seller> {
  const address = email.toLowerCase();
  const existing = await sellerByEmail(address);
  if (existing) return existing;

  const account = await stripe().accounts.create({ type: "standard", email: address });
  const { data, error } = await admin()
    .from("sellers")
    .insert({ email: address, stripe_account_id: account.id })
    .select(COLUMNS)
    .single();
  if (!error) return data;

  // Two requests at once: the other one saved its account first, so use that.
  const winner = error.code === "23505" ? await sellerByEmail(address) : null;
  if (!winner) throw error;
  return winner;
}

/** Asks Stripe whether the seller can take payments yet, and saves the answer. */
export async function syncSeller(accountId: string): Promise<boolean> {
  const account = await stripe().accounts.retrieve(accountId);
  const { error } = await admin()
    .from("sellers")
    .update({ charges_enabled: account.charges_enabled })
    .eq("stripe_account_id", accountId);
  if (error) throw error;
  return account.charges_enabled;
}

/** A single-use link to Stripe's onboarding, which picks up where the seller left off. */
export async function onboardingLink(seller: Seller, origin: string) {
  const link = await stripe().accountLinks.create({
    account: seller.stripe_account_id,
    type: "account_onboarding",
    refresh_url: `${origin}/connect/refresh?seller=${seller.id}`,
    return_url: `${origin}/connect/return?seller=${seller.id}`,
  });
  return link.url;
}
