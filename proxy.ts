import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

/** Pages that need a signed-in visitor. Everything else stays open to everyone. */
const PRIVATE = ["/profile", "/sales", "/your-listings", "/create", "/connect"];

/**
 * Keeps the Supabase session fresh on every page load, since pages themselves
 * can't write cookies, and sends signed-out visitors on private pages to sign in.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  // Stripe sends sellers back to /connect/return and /connect/refresh, which check for themselves.
  const isPrivate =
    PRIVATE.some((prefix) => path === prefix || path.startsWith(`${prefix}/`)) &&
    !path.startsWith("/connect/");
  if (!user && isPrivate) {
    const signIn = request.nextUrl.clone();
    signIn.pathname = "/sign-in";
    signIn.search = `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    const redirect = NextResponse.redirect(signIn);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }
  return response;
}

export const config = {
  // Not for the webhook, Next's own files, or images.
  matcher: ["/((?!api/|_next/static|_next/image|icon.svg|.*\\.(?:png|jpg|jpeg|gif|webp|svg)$).*)"],
};
