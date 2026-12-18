import Image from "next/image";
import Link from "next/link";
import icon from "@/app/icon.svg";

/** The mark and name in the top bar, linking home. */
export function Logo() {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2.5 rounded-lg">
      <Image src={icon} alt="" width={32} height={32} unoptimized />
      <span className="text-lg font-bold tracking-tight">Marketplace</span>
    </Link>
  );
}
