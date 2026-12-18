"use client";

import { useActionState, useState } from "react";
import { MailCheck } from "lucide-react";
import { sendSignInLink, signInWithPassword } from "@/app/sign-in/actions";
import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { EMAIL_PATTERN, MAX_EMAIL } from "@/lib/listings";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/lib/password";
import { cn } from "@/lib/utils";

type Method = "password" | "link";

export function SignInForm({ next }: { next: string }) {
  const [method, setMethod] = useState<Method>("password");

  return (
    <div className="mt-6">
      <div role="group" aria-label="Sign-in method" className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
        {(
          [
            ["password", "Password"],
            ["link", "Email link"],
          ] as const
        ).map(([key, name]) => (
          <button
            key={key}
            type="button"
            aria-pressed={method === key}
            onClick={() => setMethod(key)}
            className={cn(
              "min-h-11 rounded-lg text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
              method === key && "bg-white text-foreground shadow-sm",
            )}
          >
            {name}
          </button>
        ))}
      </div>
      {method === "password" ? <PasswordForm next={next} /> : <LinkForm next={next} />}
    </div>
  );
}

function EmailField() {
  return (
    <Field label="Email">
      <input
        type="email"
        name="email"
        required
        pattern={EMAIL_PATTERN}
        title="A full email address, like name@example.com"
        maxLength={MAX_EMAIL}
        autoComplete="email"
        placeholder=" "
      />
    </Field>
  );
}

function PasswordForm({ next }: { next: string }) {
  const [result, action, pending] = useActionState(signInWithPassword, {});

  return (
    <form action={action} className="mt-4 grid gap-3">
      <input type="hidden" name="next" value={next} />
      <EmailField />
      <Field label="Password">
        <input
          type="password"
          name="password"
          required
          minLength={MIN_PASSWORD}
          maxLength={MAX_PASSWORD}
          autoComplete="current-password"
          placeholder=" "
        />
      </Field>
      <p className="text-sm text-muted-foreground">
        New here? Pick a password of {MIN_PASSWORD}+ characters and we&apos;ll create your account.
      </p>
      <Button type="submit" size="big" disabled={pending}>
        {pending ? "Signing in…" : "Continue"}
      </Button>
      <div role="alert">{result.error && <p className="notice-error">{result.error}</p>}</div>
    </form>
  );
}

function LinkForm({ next }: { next: string }) {
  const [result, action, pending] = useActionState(sendSignInLink, {});

  if (result.sentTo) {
    return (
      <div role="status" className="box mt-4 p-6">
        <MailCheck aria-hidden className="size-8 text-primary" />
        <p className="mt-3 text-xl font-semibold">Check your email</p>
        <p className="mt-2 break-words">
          We sent a sign-in link to <strong>{result.sentTo}</strong>. Open it in this browser to
          finish signing in.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="mt-4 grid gap-3">
      <input type="hidden" name="next" value={next} />
      <EmailField />
      <Button type="submit" size="big" disabled={pending}>
        {pending ? "Sending…" : "Email me a sign-in link"}
      </Button>
      <div role="alert">{result.error && <p className="notice-error">{result.error}</p>}</div>
    </form>
  );
}
