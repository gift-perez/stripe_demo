"use client";

import { useActionState } from "react";
import { MailCheck } from "lucide-react";
import { sendSignInLink } from "@/app/sign-in/actions";
import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { EMAIL_PATTERN, MAX_EMAIL } from "@/lib/listings";

export function SignInForm({ next }: { next: string }) {
  const [result, action, pending] = useActionState(sendSignInLink, {});

  if (result.sentTo) {
    return (
      <div role="status" className="box mt-6 p-6">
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
    <form action={action} className="mt-6 grid gap-3">
      <input type="hidden" name="next" value={next} />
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
      <Button type="submit" size="big" disabled={pending}>
        {pending ? "Sending…" : "Email me a sign-in link"}
      </Button>
      <div role="alert">{result.error && <p className="notice-error">{result.error}</p>}</div>
    </form>
  );
}
