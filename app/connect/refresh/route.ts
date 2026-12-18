import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { currentUser } from "@/lib/auth";
import { onboardingLink, sellerById } from "@/lib/sellers";
import { siteOrigin } from "@/lib/stripe";

/**
 * Stripe sends sellers here when an onboarding link has expired or was already
 * used. Only the signed-in owner gets a new link, so a seller's id in a URL
 * can't open their Stripe onboarding for anybody else.
 */
export async function GET(request: NextRequest) {
  const user = await currentUser();
  if (!user) redirect("/sign-in?next=/profile");
  const seller = await sellerById(request.nextUrl.searchParams.get("seller") ?? "");
  if (!seller || seller.email !== user.email) redirect("/profile#payments");
  redirect(await onboardingLink(seller, await siteOrigin()));
}
