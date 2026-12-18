import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { safeNext, supabaseServer } from "@/lib/auth";

/** Where the emailed sign-in link lands. Swaps its one-time code for a session cookie. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const next = safeNext(params.get("next"));
  const code = params.get("code");

  if (code) {
    const { error } = await (await supabaseServer()).auth.exchangeCodeForSession(code);
    if (!error) redirect(next);
    console.error("Could not finish signing in", error);
  }
  redirect(`/sign-in?error=link&next=${encodeURIComponent(next)}`);
}
