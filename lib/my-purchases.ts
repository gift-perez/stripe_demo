const KEY = "my-purchases";

/**
 * Buying doesn't need an account, so this browser remembers the checkouts it paid for.
 * A Stripe checkout id is long and random, so only the buyer has it.
 */
export function readMyPurchaseIds(): string[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function rememberPurchase(sessionId: string) {
  try {
    const others = readMyPurchaseIds().filter((id) => id !== sessionId);
    localStorage.setItem(KEY, JSON.stringify([sessionId, ...others].slice(0, 100)));
  } catch {
    // Storage can be blocked or full. The order is saved either way.
  }
}
