"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Loader2, Search, SlidersHorizontal, X } from "lucide-react";

import type { ChildFilters } from "@/lib/data/children";
import {
  CHILD_STATUSES,
  SEXES,
  type ProgramTrack,
} from "@/lib/types";

const AGE_OPTIONS = [
  { value: "0-5", label: "Ages 0–5" },
  { value: "6-9", label: "Ages 6–9" },
  { value: "10-14", label: "Ages 10–14" },
  { value: "15-18", label: "Ages 15–18" },
  { value: "19-plus", label: "Ages 19+" },
];

export function ChildrenFilters({
  filters,
  programs,
}: {
  filters: ChildFilters;
  programs: ProgramTrack[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const activeCount = [filters.q, filters.program, filters.status, filters.sex, filters.age]
    .filter(Boolean).length;

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const query = next.toString();
    startTransition(() => {
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    });
  }

  function clearAll() {
    startTransition(() => router.replace(pathname, { scroll: false }));
  }

  return (
    <div className="card p-3 sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <form
          className="relative flex-1"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            setParam("q", String(data.get("q") ?? "").trim());
          }}
        >
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
          <input
            key={filters.q ?? "search"}
            name="q"
            defaultValue={filters.q ?? ""}
            placeholder="Search by name, code, or guardian…"
            aria-label="Search children"
            className="input pr-24 pl-10"
          />
          <button
            type="submit"
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-200"
          >
            Search
          </button>
        </form>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:flex">
          <label className="sr-only" htmlFor="filter-program">
            Filter by program
          </label>
          <select
            id="filter-program"
            className="input cursor-pointer py-2.5 lg:w-44"
            value={filters.program ?? ""}
            onChange={(event) => setParam("program", event.target.value)}
          >
            <option value="">All programs</option>
            {programs.map((program) => (
              <option key={program.code} value={program.code}>
                {program.name}
                {program.isActive ? "" : " (inactive)"}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="filter-status">
            Filter by status
          </label>
          <select
            id="filter-status"
            className="input cursor-pointer py-2.5 lg:w-36"
            value={filters.status ?? ""}
            onChange={(event) => setParam("status", event.target.value)}
          >
            <option value="">All statuses</option>
            {CHILD_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="filter-sex">
            Filter by sex
          </label>
          <select
            id="filter-sex"
            className="input cursor-pointer py-2.5 lg:w-28"
            value={filters.sex ?? ""}
            onChange={(event) => setParam("sex", event.target.value)}
          >
            <option value="">Any sex</option>
            {SEXES.map((sex) => (
              <option key={sex.value} value={sex.value}>
                {sex.label}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="filter-age">
            Filter by age
          </label>
          <select
            id="filter-age"
            className="input cursor-pointer py-2.5 lg:w-32"
            value={filters.age ?? ""}
            onChange={(event) => setParam("age", event.target.value)}
          >
            <option value="">Any age</option>
            {AGE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          {pending ? (
            <Loader2 className="size-3.5 animate-spin text-brand-500" />
          ) : (
            <SlidersHorizontal className="size-3.5 text-slate-400" />
          )}
          {activeCount > 0
            ? `${activeCount} filter${activeCount === 1 ? "" : "s"} applied`
            : "No filters applied"}
        </span>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1 font-semibold text-brand-700 transition hover:text-brand-800"
          >
            <X className="size-3.5" />
            Clear all
          </button>
        )}
      </div>
    </div>
  );
}
