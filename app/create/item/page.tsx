import type { Metadata } from "next";
import { Suspense } from "react";
import { CreateForm } from "@/components/create-form";
import { PageShell } from "@/components/page-shell";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Create new listing" };

const CATEGORY_FOR_TYPE: Record<string, string> = {
  vehicle: "vehicles",
  home: "property-rentals",
};

type Props = PageProps<"/create/item">;

export default function CreateItemPage({ searchParams }: Props) {
  return (
    <PageShell>
      {/* Not a form as the fallback: anything typed into it would be lost. */}
      <Suspense fallback={null}>
        <FormForType searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function FormForType({ searchParams }: Pick<Props, "searchParams">) {
  const type = String((await searchParams).type ?? "");
  const user = await requireUser(`/create/item${type ? `?type=${encodeURIComponent(type)}` : ""}`);
  return (
    <CreateForm
      key={type}
      sellerEmail={user.email}
      startCategory={CATEGORY_FOR_TYPE[type]}
      several={type === "multiple"}
    />
  );
}
