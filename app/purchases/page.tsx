import type { Metadata } from "next";
import { AccountPage } from "@/components/account-page";
import { MyPurchases } from "@/components/my-purchases";

export const metadata: Metadata = { title: "Your purchases", robots: { index: false } };

export default function YourPurchasesPage() {
  return (
    <AccountPage
      active="purchases"
      title="Your purchases"
      description="What you bought while signed in, plus anything bought from this browser."
    >
      <MyPurchases />
    </AccountPage>
  );
}
