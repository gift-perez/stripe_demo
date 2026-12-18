import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";

/**
 * A Supabase client that acts as the signed-in visitor, so the database's
 * access rules apply to them. Make a new one for every request.
 */
export async function supabaseServer() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase is not configured");
  const store = await cookies();
  // Supabase checks the session's expiry against the clock. This holds that
  // until a real request, so a session is never baked into a prerendered page.
  await io();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Pages can't set cookies. proxy.ts refreshes the session instead.
        }
      },
    },
  });
}

export type User = { id: string; email: string; createdAt: string };

/** The signed-in visitor, checked with Supabase, or null. Reads cookies, so keep callers behind <Suspense>. */
export const currentUser = cache(async (): Promise<User | null> => {
  const { data } = await (await supabaseServer()).auth.getUser();
  const user = data.user;
  if (!user?.email) return null;
  return { id: user.id, email: user.email.toLowerCase(), createdAt: user.created_at };
});

/** The signed-in visitor, or a trip to the sign-in page that comes back to `next`. */
export async function requireUser(next: string): Promise<User> {
  const user = await currentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return user;
}

/** Only paths on this site, so a sign-in link can't send people elsewhere. */
export function safeNext(value: unknown) {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//")
    ? value
    : "/profile";
}
