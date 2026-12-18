"use server";

import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { findOrCreateSeller, onboardingLink, syncSeller } from "@/lib/sellers";
import { siteOrigin } from "@/lib/stripe";

export type ConnectResult = { connected?: boolean; error?: string };

/** Connects the signed-in visitor's email to Stripe, or carries on where they left off. */
export async function connectStripe(): Promise<ConnectResult> {
  const user = await currentUser();
  if (!user) redirect("/sign-in?next=/profile");

  let url: string;
  try {
    const seller = await findOrCreateSeller(user.email);
    if (seller.charges_enabled || (await syncSeller(seller.stripe_account_id))) {
      return { connected: true };
    }
    url = await onboardingLink(seller, await siteOrigin());
  } catch (error) {
    console.error("Could not start Stripe onboarding", error);
    return { error: "Stripe didn't open. Try again in a moment." };
  }
  redirect(url);
}
