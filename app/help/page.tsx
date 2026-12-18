import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { buttonVariants } from "@/components/ui/button";
import { FEE_PERCENT } from "@/lib/fees";

export const metadata: Metadata = { title: "Seller help" };

const ANSWERS = [
  {
    question: "How do I get paid?",
    answer: `Sign in, then connect Stripe from your profile. Your listings get a Buy Now button, and card payments go to your Stripe account, minus our ${FEE_PERCENT}% fee and Stripe's own. Buy Now works for prices from $0.50 to $999,999.99.`,
  },
  {
    question: "How do buyers reach me?",
    answer:
      "Your email address is shown on your listing, and buyers can write to you from the listing page.",
  },
  {
    question: "What makes a good photo?",
    answer:
      "Daylight, a plain background and the whole item in the frame. Location data is removed from your photo before it's uploaded.",
  },
  {
    question: "Can I change a listing?",
    answer:
      "Not yet, so check the preview before you publish.",
  },
  {
    question: "How do I give something away?",
    answer: "Set the price to 0. The listing will say Free.",
  },
];

export default function HelpPage() {
  return (
    <PageShell>
      <div className="max-w-[60ch]">
        <h1 className="text-2xl sm:text-3xl">Seller help</h1>
        <dl className="mt-6 grid gap-6">
          {ANSWERS.map(({ question, answer }) => (
            <div key={question}>
              <dt className="font-semibold">{question}</dt>
              <dd className="mt-1">{answer}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/profile#payments" className={buttonVariants({ size: "big" })}>
            Set up payments
          </Link>
          <Link href="/create" className={buttonVariants({ size: "big", variant: "secondary" })}>
            Create new listing
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
