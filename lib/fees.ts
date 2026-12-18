/** What the marketplace keeps from each sale. */
export const FEE_PERCENT = 10;

// The smallest and largest US dollar payments Stripe accepts.
const MIN_CENTS = 50;
const MAX_CENTS = 99_999_999;

export function toCents(price: number) {
  return Math.round(price * 100);
}

export function feeCents(amountCents: number) {
  return Math.round((amountCents * FEE_PERCENT) / 100);
}

export function isPayable(price: number) {
  const cents = toCents(price);
  return cents >= MIN_CENTS && cents <= MAX_CENTS;
}
