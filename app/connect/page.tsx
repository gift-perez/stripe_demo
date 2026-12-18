import { redirect } from "next/navigation";

/** Payments are set up from the profile page now. Kept so old links still work. */
export default function ConnectPage() {
  redirect("/profile#payments");
}
