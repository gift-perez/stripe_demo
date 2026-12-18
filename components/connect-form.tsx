"use client";

import { useActionState } from "react";
import { CreditCard } from "lucide-react";
import { connectStripe } from "@/app/connect/actions";
import { Button } from "@/components/ui/button";

/** Opens Stripe's onboarding for the signed-in visitor's email. */
export function ConnectForm({ label = "Connect with Stripe" }: { label?: string }) {
  const [result, action, pending] = useActionState(connectStripe, {});

  return (
    <form action={action} className="grid gap-3">
      <Button type="submit" size="big" disabled={pending} className="gap-2 justify-self-start">
        <CreditCard aria-hidden className="size-5" />
        {pending ? "Opening Stripe…" : label}
      </Button>
      <div role="status">
        {result.error && <p className="notice-error">{result.error}</p>}
        {result.connected && (
          <p className="notice">You&apos;re connected, and your listings can be bought.</p>
        )}
      </div>
    </form>
  );
}
