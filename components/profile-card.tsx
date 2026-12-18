"use client";

import { useActionState, useState } from "react";
import { CalendarDays, Mail, MapPin, SquarePen } from "lucide-react";
import { type ProfileResult, saveProfile } from "@/app/profile/actions";
import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { MAX_LOCATION, MAX_NAME } from "@/lib/listings";
import { cn } from "@/lib/utils";

/** The profile's top card, which turns into a form for Edit profile. */
export function ProfileCard({
  avatar,
  name,
  location,
  email,
  memberSince,
  canSell,
}: {
  avatar: React.ReactNode;
  name: string | null;
  location: string | null;
  email: string;
  memberSince: string;
  canSell: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [result, action, pending] = useActionState(
    async (previous: ProfileResult, form: FormData) => {
      const next = await saveProfile(previous, form);
      if (next.saved) setEditing(false);
      return next;
    },
    {},
  );

  return (
    <section className="box p-5 sm:p-7">
      <div className="flex items-start gap-4 sm:gap-5">
        {avatar}
        <div className="min-w-0 flex-1 pt-1">
          <h1 className={cn("text-2xl break-words", !name && "text-muted-foreground")}>
            {name ?? "Add your name"}
          </h1>
          <span
            className={cn(
              "mt-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
              canSell ? "bg-success-soft text-success" : "bg-muted text-muted-foreground",
            )}
          >
            {canSell ? "Ready to sell" : "Member"}
          </span>
        </div>
        {!editing && (
          <Button
            variant="secondary"
            onClick={() => setEditing(true)}
            className="h-10 shrink-0 gap-2 rounded-xl px-3.5 max-sm:size-11 max-sm:px-0"
          >
            <SquarePen aria-hidden className="size-4" />
            <span className="max-sm:sr-only">Edit profile</span>
          </Button>
        )}
      </div>

      {editing ? (
        <form action={action} className="mt-6 grid gap-3">
          <Field label="Name">
            <input
              name="name"
              defaultValue={name ?? ""}
              maxLength={MAX_NAME}
              autoComplete="name"
              placeholder=" "
            />
          </Field>
          <Field label="Location">
            <input
              name="location"
              defaultValue={location ?? ""}
              maxLength={MAX_LOCATION}
              autoComplete="address-level2"
              placeholder=" "
            />
          </Field>
          <div role="alert">{result.error && <p className="notice-error">{result.error}</p>}</div>
          <div className="flex gap-3">
            <Button type="submit" disabled={pending} className="h-11 rounded-xl px-5">
              {pending ? "Saving…" : "Save profile"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setEditing(false)}
              className="h-11 rounded-xl px-5"
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          <Detail icon={Mail} label="Email">
            {email}
          </Detail>
          <Detail icon={CalendarDays} label="Member since">
            {memberSince}
          </Detail>
          <Detail icon={MapPin} label="Location">
            {location ?? <span className="text-muted-foreground">Not specified</span>}
          </Detail>
        </dl>
      )}
    </section>
  );
}

function Detail({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Mail;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <Icon aria-hidden className="mt-1 size-5 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <dt className="text-sm text-muted-foreground">{label}</dt>
        <dd className="font-medium break-words">{children}</dd>
      </div>
    </div>
  );
}
