"use client";

import { useEffect } from "react";
import { rememberPurchase } from "@/lib/my-purchases";

/** Adds this checkout to the purchases page in this browser. */
export function RememberPurchase({ sessionId }: { sessionId: string }) {
  useEffect(() => rememberPurchase(sessionId), [sessionId]);
  return null;
}
