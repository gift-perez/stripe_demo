import { Suspense } from "react";
import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { SignInForm } from "@/components/sign-in-form";
import { safeNext } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

type Props = PageProps<"/sign-in">;

export default function SignInPage({ searchParams }: Props) {
  return (
    <PageShell>
      <div className="mx-auto max-w-[28rem] lg:mt-[6vh]">
        <h1 className="text-2xl sm:text-3xl">Sign in</h1>
        <p className="mt-2 text-muted-foreground">
          No password needed. We&apos;ll email you a link, and your first sign-in creates your
          account.
        </p>
        <Suspense fallback={null}>
          <Form searchParams={searchParams} />
        </Suspense>
      </div>
    </PageShell>
  );
}

async function Form({ searchParams }: Pick<Props, "searchParams">) {
  const { next, error } = await searchParams;
  return (
    <>
      {error && (
        <p role="alert" className="notice-error mt-6">
          That sign-in link has expired or was already used. Send yourself a new one.
        </p>
      )}
      <SignInForm next={safeNext(next)} />
    </>
  );
}
