import Link from "next/link";
import { ChevronRight, SearchX, UserPlus, Users } from "lucide-react";

import { ChildAvatar } from "@/components/children/child-avatar";
import type { ChildListItem, ProgramTrack } from "@/lib/types";
import {
  formatDate,
  getAge,
  programBadgeClass,
  programName,
  statusBadgeClass,
  statusLabel,
} from "@/lib/utils";

export function ChildrenTable({
  children,
  programs,
  hasFilters,
}: {
  children: ChildListItem[];
  programs: ProgramTrack[];
  hasFilters: boolean;
}) {
  if (children.length === 0) {
    return (
      <div className="card mt-5 flex flex-col items-center justify-center px-6 py-16 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
          {hasFilters ? (
            <SearchX className="size-6" />
          ) : (
            <Users className="size-6" />
          )}
        </span>
        <h2 className="mt-4 font-display text-lg font-bold text-ink">
          {hasFilters ? "No children match these filters" : "No children yet"}
        </h2>
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">
          {hasFilters
            ? "Try a different name, program, or age group — or clear the filters to see everyone."
            : "Start by onboarding the first child into the program. Profiles hold the details staff need for sponsorship and follow-up."}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {hasFilters && (
            <Link href="/children" className="btn-secondary">
              Clear filters
            </Link>
          )}
          <Link href="/children/new" className="btn-primary">
            <UserPlus className="size-4" />
            Onboard a child
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="card mt-5 overflow-hidden">
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
              <th scope="col" className="px-5 py-3">Child</th>
              <th scope="col" className="px-3 py-3">Program</th>
              <th scope="col" className="px-3 py-3">Age</th>
              <th scope="col" className="px-3 py-3">Guardian</th>
              <th scope="col" className="px-3 py-3">Status</th>
              <th scope="col" className="px-3 py-3">Enrolled</th>
              <th scope="col" className="w-10 px-3 py-3">
                <span className="sr-only">Open</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {children.map((child) => {
              const age = getAge(child.birthdate);
              return (
                <tr
                  key={child.id}
                  className="group transition hover:bg-brand-50/40"
                >
                  <td className="px-5 py-3">
                    <Link
                      href={`/children/${child.id}`}
                      className="flex items-center gap-3"
                    >
                      <ChildAvatar child={child} />
                      <span className="min-w-0 leading-tight">
                        <span className="block truncate font-semibold text-ink transition group-hover:text-brand-700">
                          {child.firstName} {child.lastName}
                        </span>
                        <span className="mt-0.5 block text-[11px] font-medium tracking-wide text-slate-400">
                          {child.code}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-3 py-3">
                    <span className={`badge ${programBadgeClass(child.program)}`}>
                      {programName(programs, child.program)}
                    </span>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-slate-600">
                    {age !== null ? `${age} yrs` : "—"}
                    <span className="ml-1.5 text-xs text-slate-400">
                      {child.sex === "male" ? "M" : "F"}
                    </span>
                  </td>
                  <td className="max-w-40 truncate px-3 py-3 text-slate-600">
                    {child.guardianName ?? "—"}
                  </td>
                  <td className="px-3 py-3">
                    <span className={`badge ${statusBadgeClass(child.status)}`}>
                      <span className="size-1.5 rounded-full bg-current opacity-70" />
                      {statusLabel(child.status)}
                    </span>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-slate-500">
                    {formatDate(child.enrolledAt)}
                  </td>
                  <td className="px-3 py-3">
                    <Link
                      href={`/children/${child.id}`}
                      aria-label={`Open ${child.firstName} ${child.lastName}`}
                      className="flex size-8 items-center justify-center rounded-lg text-slate-300 transition group-hover:bg-white group-hover:text-brand-600"
                    >
                      <ChevronRight className="size-4" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-slate-100 md:hidden">
        {children.map((child) => {
          const age = getAge(child.birthdate);
          return (
            <li key={child.id}>
              <Link
                href={`/children/${child.id}`}
                className="flex items-start gap-3 px-4 py-4 transition hover:bg-brand-50/40"
              >
                <ChildAvatar child={child} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-3">
                    <span className="font-semibold text-ink">
                      {child.firstName} {child.lastName}
                    </span>
                    <ChevronRight className="mt-0.5 size-4 shrink-0 text-slate-300" />
                  </span>
                  <span className="mt-0.5 block text-[11px] font-medium tracking-wide text-slate-400">
                    {child.code} · {age !== null ? `${age} yrs` : "—"} ·{" "}
                    {child.sex === "male" ? "Male" : "Female"}
                  </span>
                  <span className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className={`badge ${programBadgeClass(child.program)}`}>
                      {programName(programs, child.program)}
                    </span>
                    <span className={`badge ${statusBadgeClass(child.status)}`}>
                      {statusLabel(child.status)}
                    </span>
                  </span>
                  <span className="mt-2 block text-xs text-slate-500">
                    Guardian: {child.guardianName ?? "—"} · Enrolled{" "}
                    {formatDate(child.enrolledAt)}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
