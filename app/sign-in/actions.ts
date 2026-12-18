"use server";

import { redirect } from "next/navigation";
import { safeNext, supabaseServer } from "@/lib/auth";
import { EMAIL_PATTERN, MAX_EMAIL } from "@/lib/listings";
import { siteOrigin } from "@/lib/stripe";

export type SignInResult = { sentTo?: string; error?: string };

const EMAIL = new RegExp(`^${EMAIL_PATTERN}$`);

/** Emails a one-time sign-in link. New emails get an account the first time. */
export async function sendSignInLink(_: SignInResult, form: FormData): Promise<SignInResult> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > MAX_EMAIL) {
    return { error: "Enter a full email address, like name@example.com." };
  }
  const next = safeNext(form.get("next"));
  const origin = await siteOrigin();

  const { error } = await (await supabaseServer()).auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error) {
    console.error("Could not send a sign-in link", error);
    return {
      error:
        error.status === 429
          ? "Too many sign-in emails just now. Wait a minute and try again."
          : "The email didn't send. Try again in a moment.",
    };
  }
  return { sentTo: email };
}

export async function signOut() {
  await (await supabaseServer()).auth.signOut();
  redirect("/");
}
