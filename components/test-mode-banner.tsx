import { FlaskConical } from "lucide-react";

/**
 * Tells visitors payments are in Stripe test mode and how to try one.
 * Shows only while the site runs on test keys, so it disappears by itself
 * if live keys are ever put in.
 */
export function TestModeBanner() {
  if (!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.startsWith("pk_test_")) return null;

  return (
    <div className="flex items-center justify-center gap-2 border-b border-[#f9dbaf] bg-warning-soft px-4 py-2 text-center text-sm text-warning">
      <FlaskConical aria-hidden className="size-4 shrink-0" />
      <p>
        <span className="font-semibold">Demo in test mode.</span> No real money is charged. Pay with
        card <span className="font-mono font-semibold whitespace-nowrap">4242 4242 4242 4242</span>
        <span className="max-sm:hidden">, any future date and any CVC</span>.
      </p>
    </div>
  );
}
