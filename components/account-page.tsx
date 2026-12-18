import { PageShell } from "@/components/page-shell";

/** The frame for "Your listings" and "Your purchases": a title, a main action and the page. */
export function AccountPage({
  active,
  title,
  description,
  action,
  children,
}: {
  active: "listings" | "purchases";
  title: string;
  description: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <PageShell active={active}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl">{title}</h1>
          <p className="mt-1 text-muted-foreground">{description}</p>
        </div>
        {action}
      </div>
      {children}
    </PageShell>
  );
}
