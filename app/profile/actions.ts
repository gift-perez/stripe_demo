"use server";

import { refresh } from "next/cache";
import { currentUser, supabaseServer } from "@/lib/auth";
import { MAX_LOCATION, MAX_NAME } from "@/lib/listings";

export type ProfileResult = { saved?: boolean; error?: string };

/** Saves the signed-in visitor's name and location. The database only lets them change their own. */
export async function saveProfile(_: ProfileResult, form: FormData): Promise<ProfileResult> {
  const user = await currentUser();
  if (!user) return { error: "Sign in again to save your profile." };

  const name = String(form.get("name") ?? "").trim().slice(0, MAX_NAME) || null;
  const location = String(form.get("location") ?? "").trim().slice(0, MAX_LOCATION) || null;

  const { error } = await (await supabaseServer())
    .from("profiles")
    .upsert({ id: user.id, name, location });
  if (error) {
    console.error("Could not save the profile", error);
    return { error: "Your profile didn't save. Try again in a moment." };
  }
  refresh();
  return { saved: true };
}
