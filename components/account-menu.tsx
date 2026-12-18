import Link from "next/link";
import { LogOut } from "lucide-react";
import { signOut } from "@/app/sign-in/actions";
import { currentUser } from "@/lib/auth";
import { profileFor } from "@/lib/profiles";
import { cn } from "@/lib/utils";

/** Two letters for an avatar: from the name if there is one, else the email. */
export function initials(name: string | null, email: string) {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words.at(-1)![0]).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return email.slice(0, 2).toUpperCase();
}

export function Avatar({ text, className }: { text: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-accent font-semibold text-accent-foreground ring-1 ring-[#c7dafb] ring-inset",
        className,
      )}
    >
      {text}
    </span>
  );
}

/** The top bar's right side. Reads the session, so it sits behind <Suspense>. */
export async function AccountMenu() {
  const user = await currentUser();
  if (!user) {
    return (
      <Link
        href="/sign-in"
        className="flex h-10 items-center rounded-xl bg-primary px-4 font-semibold text-primary-foreground transition-colors hover:bg-[#1257c2] active:translate-y-px"
      >
        Sign in
      </Link>
    );
  }

  const profile = await profileFor(user);
  return (
    <div className="flex items-center gap-2">
      <Link
        href="/profile"
        className="flex min-h-11 items-center gap-2.5 rounded-full py-1 pr-3 pl-1 transition-colors hover:bg-muted"
      >
        <Avatar text={initials(profile.name, user.email)} className="size-9 text-sm" />
        <span className="max-w-48 truncate text-sm font-medium max-sm:hidden">
          {profile.name ?? user.email}
        </span>
      </Link>
      <form action={signOut}>
        <button
          type="submit"
          aria-label="Sign out"
          title="Sign out"
          className="grid size-11 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <LogOut aria-hidden className="size-[18px]" />
        </button>
      </form>
    </div>
  );
}
