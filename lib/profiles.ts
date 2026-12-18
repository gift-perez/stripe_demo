import "server-only";
import { cache } from "react";
import { supabaseServer, type User } from "./auth";

export type Profile = { name: string | null; location: string | null };

/** The signed-in visitor's own profile. Empty until they first save it. */
export const profileFor = cache(async (user: User): Promise<Profile> => {
  const { data, error } = await (await supabaseServer())
    .from("profiles")
    .select("name, location")
    .eq("id", user.id)
    .maybeSingle();
  if (error) {
    // Before the profiles table exists, show the page without a name.
    console.error("Could not load the profile", error);
    return { name: null, location: null };
  }
  return { name: data?.name ?? null, location: data?.location ?? null };
});
