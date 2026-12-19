import type { Metadata } from "next";
import Link from "next/link";
import { UserPlus, Users } from "lucide-react";

import { ChildrenFilters } from "@/components/children/children-filters";
import { ChildrenTable } from "@/components/children/children-table";
import { listChildren, type ChildFilters } from "@/lib/data/children";
import { listProgramTracks } from "@/lib/data/programs";

export const metadata: Metadata = { title: "Children" };
export const dynamic = "force-dynamic";

function single(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ChildrenPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters: ChildFilters = {
    q: single(params.q) ?? "",
    program: single(params.program) ?? "",
    status: single(params.status) ?? "",
    sex: single(params.sex) ?? "",
    age: single(params.age) ?? "",
  };

  const [children, programs] = await Promise.all([
    listChildren(filters),
    listProgramTracks(),
  ]);
  const hasFilters = Boolean(
    filters.q || filters.program || filters.status || filters.sex || filters.age,
  );
  const deleted = single(params.deleted) === "1";

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-600">
            Child profiles
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
            Children
          </h1>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-500">
            Every child onboarded into the program, from the first sponsor
            group in 2015 to today&apos;s center, home-based, Amplius, and
            satellite tracks.
          </p>
        </div>
        <Link href="/children/new" className="btn-primary shrink-0 self-start sm:self-auto">
          <UserPlus className="size-4" />
          Onboard a child
        </Link>
      </div>

      {deleted && (
        <p
          role="status"
          className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          Child profile deleted.
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2 text-sm text-slate-500">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
          <Users className="size-3.5 text-brand-500" />
          {children.length} {children.length === 1 ? "profile" : "profiles"}
          {hasFilters && (
            <span className="font-normal text-slate-400">matching</span>
          )}
        </span>
        <span className="text-xs text-slate-400">
          Most recently onboarded first
        </span>
      </div>

      <div className="mt-3">
        <ChildrenFilters filters={filters} programs={programs} />
      </div>

      <ChildrenTable
        children={children}
        programs={programs}
        hasFilters={hasFilters}
      />
    </div>
  );
}
