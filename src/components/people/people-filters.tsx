"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Counted = { value: string; count: number };

const signals = [
  { value: "", label: "Any signal" },
  { value: "campus", label: "Same campus" },
  { value: "hometown", label: "Same hometown" },
  { value: "company", label: "Shared company" },
  { value: "skills", label: "Skill overlap" },
  { value: "language", label: "Shared language" },
];

const sorts = [
  { value: "score", label: "Match score" },
  { value: "name", label: "Name A–Z" },
  { value: "company", label: "Startup A–Z" },
];

export function PeopleFilters({
  sectors,
  cities,
  stages,
  total,
}: {
  sectors: Counted[];
  cities: Counted[];
  stages: Counted[];
  total: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState(params.get("q") ?? "");

  const current = {
    sector: params.get("sector") ?? "",
    city: params.get("city") ?? "",
    stage: params.get("stage") ?? "",
    signal: params.get("signal") ?? "",
    sort: params.get("sort") ?? "score",
  };

  function push(next: Record<string, string | null>) {
    const sp = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value) sp.set(key, value);
      else sp.delete(key);
    }
    sp.delete("page");
    startTransition(() => {
      router.push(`${pathname}?${sp.toString()}`, { scroll: false });
    });
  }

  const activeCount = [
    params.get("q"),
    current.sector,
    current.city,
    current.stage,
    current.signal,
  ].filter(Boolean).length;

  return (
    <div className="surface rounded-2xl p-4 sm:p-5">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          push({ q: query.trim() || null });
        }}
        className="flex flex-col gap-3 lg:flex-row lg:items-center"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/30" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search a founder, company, sector, skill or city…"
            className="h-11 w-full rounded-xl border border-ink/15 bg-[#fffdf7] pl-10 pr-3 text-[13px] text-ink placeholder:text-ink/35 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/10"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                push({ q: null });
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink/35 hover:bg-ink/5 hover:text-ink"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-forest px-4 text-[12.5px] font-medium text-paper transition-colors hover:bg-forest-soft"
          >
            {pending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <SlidersHorizontal className="h-3.5 w-3.5" />
            )}
            Apply
          </button>
          {activeCount ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                startTransition(() => router.push(pathname, { scroll: false }));
              }}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-ink/12 px-3 text-[12px] font-medium text-ink/55 transition-colors hover:border-ink/25 hover:text-ink"
            >
              <X className="h-3.5 w-3.5" /> Clear {activeCount}
            </button>
          ) : null}
        </div>
      </form>

      <div className="mt-4 grid gap-3 border-t border-ink/8 pt-4 sm:grid-cols-2 lg:grid-cols-5">
        <FilterSelect
          label="Sector"
          value={current.sector}
          placeholder={`All sectors (${sectors.length})`}
          options={sectors.map((item) => ({
            value: item.value,
            label: `${item.value} (${item.count})`,
          }))}
          onChange={(value) => push({ sector: value || null })}
        />
        <FilterSelect
          label="City"
          value={current.city}
          placeholder={`All cities (${cities.length})`}
          options={cities.map((item) => ({
            value: item.value,
            label: `${item.value} (${item.count})`,
          }))}
          onChange={(value) => push({ city: value || null })}
        />
        <FilterSelect
          label="Stage"
          value={current.stage}
          placeholder="Any stage"
          options={stages.map((item) => ({
            value: item.value,
            label: `${item.value} (${item.count})`,
          }))}
          onChange={(value) => push({ stage: value || null })}
        />
        <FilterSelect
          label="Signal"
          value={current.signal}
          placeholder="Any signal"
          options={signals.filter((item) => item.value).map((item) => ({
            value: item.value,
            label: item.label,
          }))}
          onChange={(value) => push({ signal: value || null })}
        />
        <FilterSelect
          label="Sort"
          value={current.sort}
          placeholder="Match score"
          options={sorts.filter((item) => item.value !== "score").map((item) => ({
            value: item.value,
            label: item.label,
          }))}
          onChange={(value) => push({ sort: value === "score" ? null : value })}
        />
      </div>

      <div className="mt-3 flex items-center justify-between text-[10px] text-ink/35">
        <span>
          {total} founders in the graph · ranking is deterministic and recomputes when you edit
          your profile
        </span>
        <span className={cn("hidden font-mono sm:block", pending && "text-saffron")}>
          {pending ? "updating…" : "ready"}
        </span>
      </div>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  placeholder,
  options,
  onChange,
}: {
  label: string;
  value: string;
  placeholder: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.14em] text-ink/35">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-full appearance-none rounded-lg border border-ink/12 bg-[#fffdf7] px-2.5 text-[11.5px] text-ink/75 focus:border-forest focus:outline-none"
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
