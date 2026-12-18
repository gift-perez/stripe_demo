import Form from "next/form";
import { Search } from "lucide-react";

export function SearchForm({ category, search = "" }: { category?: string; search?: string }) {
  return (
    <Form action="/" role="search" className="relative w-full">
      {category && <input type="hidden" name="category" value={category} />}
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
      />
      <input
        key={search}
        type="search"
        name="q"
        defaultValue={search}
        maxLength={100}
        aria-label="Search listings"
        placeholder="Search listings"
        className="field h-11 w-full bg-panel pr-3 pl-11 placeholder:text-muted-foreground"
      />
    </Form>
  );
}
