import { type Section, SiteShell } from "./site-shell";

/** The site's frame around a page that isn't the listings browser. */
export function PageShell({ active, children }: { active?: Section; children: React.ReactNode }) {
  return (
    <SiteShell active={active}>
      <div className="mx-auto max-w-[1300px]">{children}</div>
    </SiteShell>
  );
}
