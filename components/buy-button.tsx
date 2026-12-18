"use client";

import { useActionState } from "react";
import { buyNow, type BuyResult } from "@/app/item/[id]/buy";
import { Button } from "@/components/ui/button";

export function BuyButton({ listingId }: { listingId: string }) {
  const [result, action, pending] = useActionState<BuyResult>(() => buyNow(listingId), {});

  return (
    <form action={action} className="mt-6 grid gap-3">
      <Button type="submit" size="big" disabled={pending} className="w-full">
        {pending ? "Opening checkout…" : "Buy Now"}
      </Button>
      <div role="status">
        {result.error && <p className="notice-error">{result.error}</p>}
      </div>
    </form>
  );
}
