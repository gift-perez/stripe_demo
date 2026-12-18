"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Checks again every 2 seconds, for up to a minute, while Stripe's webhook is on its way. */
export function RefreshUntilSaved() {
  const router = useRouter();
  useEffect(() => {
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      if (tries >= 30) clearInterval(timer);
      router.refresh();
    }, 2000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
