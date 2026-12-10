import type { Metadata } from "next";
import { Info, Layers3, ShieldCheck } from "lucide-react";

import { ProgramCreateForm } from "@/components/programs/program-create-form";
import { ProgramRow } from "@/components/programs/program-row";
import { getStaffUser } from "@/lib/auth";
import { listProgramTracksWithCounts } from "@/lib/data/programs";

export const metadata: Metadata = { title: "Program tracks" };
export const dynamic = "force-dynamic";

export default async function ProgramsPage() {
  const [tracks, user] = await Promise.all([
    listProgramTracksWithCounts(),
    getStaffUser(),
  ]);
  const canManage = Boolean(user?.hasStaffProfile && user.role === "admin");
  const activeCount = tracks.filter((track) => track.isActive).length;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-600">
            Configuration
          </p>
          <h1 className="mt-1 flex items-center gap-2 font-display text-2xl font-extrabold sm:text-3xl">
            <Layers3 className="size-6 text-brand-500" />
            Program tracks
          </h1>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-500">
            The enrollment tracks children can be placed in. Only active tracks
            appear in the onboarding form; existing profiles keep their track
            even if it is later deactivated.
          </p>
        </div>
        <span className="badge shrink-0 self-start bg-white text-slate-600 ring-1 ring-slate-200 sm:self-auto">
          {tracks.length} total · {activeCount} active
        </span>
      </div>

      {canManage ? (
        <ProgramCreateForm />
      ) : (
        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" />
          <p>
            You&apos;re signed in as <strong>Staff</strong>. You can view the
            tracks, but only an admin can add, rename, deactivate, or delete
            them. Sign out and use the <strong>Admin</strong> toggle to make
            changes.
          </p>
        </div>
      )}

      <section className="card mt-5 overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-3">
          <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
            Tracks
          </h2>
          <p className="text-[11px] text-slate-400">
            Used by the onboarding wizard
          </p>
        </div>

        {tracks.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
              <Layers3 className="size-5" />
            </span>
            <h3 className="mt-4 font-display text-base font-bold text-ink">
              No program tracks yet
            </h3>
            <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">
              {canManage
                ? "Add the first track above. Until at least one is active, onboarding a child is paused."
                : "Ask an admin to add at least one track. Onboarding is paused until then."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {tracks.map((track) => (
              <ProgramRow
                key={track.code}
                track={track}
                canManage={canManage}
              />
            ))}
          </ul>
        )}
      </section>

      <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-slate-400">
        <Info className="mt-0.5 size-3.5 shrink-0" />
        <span>
          Renaming a track updates its label everywhere. A track can only be
          deleted while no child uses it — deactivate it instead to retire a
          track without touching existing profiles.
        </span>
      </p>
    </div>
  );
}
