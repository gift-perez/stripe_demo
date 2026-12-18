"use server";

import { redirect } from "next/navigation";
import { safeNext, supabaseServer } from "@/lib/auth";
import { EMAIL_PATTERN, MAX_EMAIL } from "@/lib/listings";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/lib/password";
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

/**
 * Signs in with a password, or creates the account if the email is new.
 * No email is sent when "Confirm email" is off in Supabase, so anyone,
 * a reviewer included, can make an account straight away.
 */
export async function signInWithPassword(_: SignInResult, form: FormData): Promise<SignInResult> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!EMAIL.test(email) || email.length > MAX_EMAIL) {
    return { error: "Enter a full email address, like name@example.com." };
  }
  if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
    return { error: `Use a password of ${MIN_PASSWORD} to ${MAX_PASSWORD} characters.` };
  }
  const next = safeNext(form.get("next"));
  const auth = (await supabaseServer()).auth;

  const signIn = await auth.signInWithPassword({ email, password });
  if (!signIn.error) redirect(next);
  if (signIn.error.code !== "invalid_credentials") return failed(signIn.error);

  // Wrong password, or no account yet: try making one.
  const signUp = await auth.signUp({ email, password });
  if (signUp.error) {
    return signUp.error.code === "user_already_exists"
      ? { error: WRONG_PASSWORD }
      : failed(signUp.error);
  }
  if (signUp.data.session) redirect(next);
  // No session means "Confirm email" is on in Supabase. A new account has an
  // identity; an existing one comes back with none (Supabase hides it so
  // nobody can probe which emails have accounts).
  if (signUp.data.user?.identities?.length) {
    return { error: "Check your email to confirm your account, then sign in here." };
  }
  return { error: WRONG_PASSWORD };
}

const WRONG_PASSWORD =
  "That password doesn't match this email. If you signed up with an email link, choose Email link instead.";

function failed(error: { status?: number; message: string }): SignInResult {
  console.error("Password sign-in failed", error);
  return {
    error:
      error.status === 429
        ? "Too many tries just now. Wait a minute and try again."
        : "Couldn't sign you in. Try again in a moment.",
  };
}

export async function signOut() {
  await (await supabaseServer()).auth.signOut();
  redirect("/");
}
