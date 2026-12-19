import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  HeartPulse,
  Layers3,
  LayoutDashboard,
  Plus,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";

import { getStaffUser } from "@/lib/auth";
import { getAdminDashboardData } from "@/lib/data/dashboard";
import {
  formatDate,
  programBadgeClass,
  statusBadgeClass,
  statusLabel,
} from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getStaffUser();
  const isAdmin = Boolean(user?.hasStaffProfile && user.role === "admin");
  const data = await getAdminDashboardData(isAdmin);

  const trackLabelMap = new Map(
    data.programStats.map((track) => [track.code, track.name]),
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-600">
            {isAdmin ? "Administration Overview" : "Program Overview"}
          </p>
          <h1 className="mt-1 flex items-center gap-2 font-display text-2xl font-extrabold sm:text-3xl">
            <LayoutDashboard className="size-6 text-brand-500" />
            Dashboard
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500">
            Real-time enrollment, program track distribution, upcoming
            activities, and attendance summary for Pulong Yantok Child
            Development Center.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <Link href="/programs" className="btn-secondary">
              <Layers3 className="size-4" />
              Manage tracks
            </Link>
          )}
          <Link href="/calendar?compose=activity" className="btn-secondary">
            <Plus className="size-4" />
            New activity
          </Link>
          <Link href="/children/new" className="btn-primary">
            <UserPlus className="size-4" />
            Onboard a child
          </Link>
        </div>
      </div>

      {/* Admin Setup Alert if no active tracks */}
      {data.activeTrackCount === 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-900 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
            <p>
              <span className="font-semibold">
                Action required: No active program tracks.
              </span>{" "}
              Child onboarding is paused until at least one active track is
              configured.
            </p>
          </div>
          {isAdmin && (
            <Link
              href="/programs"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-amber-900 underline underline-offset-2 hover:text-amber-700"
            >
              Add track now
              <ArrowRight className="size-3.5" />
            </Link>
          )}
        </div>
      )}

      {/* Top 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          icon={Users}
          label="Active children"
          value={String(data.childrenStats.active)}
          sub={`${data.childrenStats.total} total enrolled · ${data.childrenStats.graduated} graduated`}
          href="/children?status=active"
        />
        <KpiCard
          icon={Layers3}
          label="Program tracks"
          value={String(data.activeTrackCount)}
          sub={`${data.totalTrackCount} configured ${data.totalTrackCount === 1 ? "track" : "tracks"}`}
          href="/programs"
        />
        <KpiCard
          icon={CalendarDays}
          label="Activity schedules"
          value={String(data.scheduleCount)}
          sub={`${data.upcomingOccurrences.length} sessions in next 7 days`}
          href="/calendar"
        />
        <KpiCard
          icon={CheckCircle2}
          label="Attendance rate"
          value={
            data.attendanceStats.ratePercent !== null
              ? `${data.attendanceStats.ratePercent}%`
              : "—"
          }
          sub={
            data.attendanceStats.totalMarked > 0
              ? `${data.attendanceStats.attendedCount} attended of ${data.attendanceStats.totalMarked} marks`
              : "No attendance recorded yet"
          }
          href="/calendar"
        />
      </div>

      {/* Middle Section: Program Track Breakdown + Demographics/Health */}
      <div className="grid gap-5 lg:grid-cols-3">
        <section className="card p-5 sm:p-6 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-ink">
                Enrollment by program track
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Active vs. total child profiles across PYCDC tracks
              </p>
            </div>
            <Link
              href="/programs"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              View all tracks
            </Link>
          </div>

          {data.programStats.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
              No program tracks created yet.
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {data.programStats.map((track) => {
                const max = Math.max(data.childrenStats.total, 1);
                const widthPct = Math.round((track.activeCount / max) * 100);
                return (
                  <div key={track.code} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className={`badge ${programBadgeClass(track.code)}`}
                        >
                          {track.name}
                        </span>
                        {!track.isActive && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                            Inactive
                          </span>
                        )}
                      </div>
                      <span className="font-semibold text-slate-700">
                        {track.activeCount} active{" "}
                        <span className="font-normal text-slate-400">
                          / {track.totalCount} total
                        </span>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-brand-500 transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="card flex flex-col justify-between p-5 sm:p-6">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Roster & health coverage
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Sex distribution, status, and medical records
            </p>

            <dl className="mt-5 space-y-3 text-sm">
              <StatLine label="Male" value={data.childrenStats.male} />
              <StatLine label="Female" value={data.childrenStats.female} />
              <StatLine
                label="Graduated"
                value={data.childrenStats.graduated}
              />
              <StatLine
                label="Withdrawn"
                value={data.childrenStats.withdrawn}
              />
            </dl>
          </div>

          <div className="mt-5 rounded-xl bg-brand-50/80 p-3.5 ring-1 ring-brand-100">
            <div className="flex items-center gap-2 text-xs font-bold text-brand-900">
              <HeartPulse className="size-4 text-brand-600" />
              Health records logged
            </div>
            <p className="mt-1 text-xs leading-relaxed text-brand-800/80">
              <span className="font-bold text-brand-950">
                {data.childrenStats.withHealthRecord}
              </span>{" "}
              of{" "}
              <span className="font-bold text-brand-950">
                {data.childrenStats.total}
              </span>{" "}
              child profiles have blood type, allergy, or staff medical notes.
            </p>
          </div>
        </section>
      </div>

      {/* Bottom Section: Recent Children + Upcoming Activities */}
      <div className="grid gap-5 lg:grid-cols-3">
        <section className="card overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
              Recently onboarded children
            </h2>
            <Link
              href="/children"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              View roster
            </Link>
          </div>

          {data.recentChildren.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-slate-500">
              No child profiles onboarded yet.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.recentChildren.map((child) => (
                <li key={child.id}>
                  <Link
                    href={`/children/${child.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {child.fullName}{" "}
                        <span className="font-mono text-xs font-normal text-slate-400">
                          ({child.code})
                        </span>
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        Guardian: {child.guardianName ?? "Not recorded"} ·
                        Enrolled {formatDate(child.enrolledAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`badge hidden sm:inline-flex ${programBadgeClass(child.program)}`}
                      >
                        {trackLabelMap.get(child.program) ?? child.program}
                      </span>
                      <span
                        className={`badge ${statusBadgeClass(child.status)}`}
                      >
                        {statusLabel(child.status)}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
              Upcoming 7 days
            </h2>
            <Link
              href="/calendar"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              Calendar
            </Link>
          </div>

          {data.upcomingOccurrences.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs leading-relaxed text-slate-500">
              No scheduled activities in the next 7 days.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.upcomingOccurrences.map((item) => (
                <li key={`${item.id}-${item.date}`}>
                  <Link
                    href={`/calendar/activities/${item.id}?date=${item.date}`}
                    className="block px-5 py-3 transition hover:bg-slate-50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-brand-700">
                        {formatDate(item.date)}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {item.timeLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-sm font-semibold text-ink">
                      {item.title}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      {item.categoryName}
                      {item.venue ? ` · ${item.venue}` : ""}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Admin-Only Section: Staff & Administrator Accounts */}
      {isAdmin && (
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-brand-600" />
              <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-600">
                Admin · Portal Staff & Administrators
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[11px] text-slate-400">
                {data.staffMembers.length} registered{" "}
                {data.staffMembers.length === 1 ? "account" : "accounts"}
              </span>
              <Link
                href="/staff"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
              >
                Manage access
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>

          <ul className="divide-y divide-slate-100">
            {data.staffMembers.map((member) => (
              <li
                key={member.id}
                className="flex items-center justify-between gap-3 px-5 py-3 text-sm"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <UserCheck className="size-4 shrink-0 text-slate-400" />
                  <span className="truncate font-semibold text-ink">
                    {member.fullName}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={
                      member.role === "admin"
                        ? "badge bg-brand-50 text-brand-800 ring-1 ring-brand-100"
                        : "badge bg-slate-100 text-slate-600"
                    }
                  >
                    {member.role === "admin" ? "Administrator" : "Staff"}
                  </span>
                  <span
                    className={
                      member.isActive
                        ? "badge bg-emerald-50 text-emerald-700"
                        : "badge bg-rose-50 text-rose-700"
                    }
                  >
                    {member.isActive ? "Active" : "Disabled"}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  href,
}: {
  icon: typeof Users;
  label: string;
  value: string;
  sub: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="card group block p-5 transition hover:border-brand-200 hover:shadow-sm"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">
          {label}
        </span>
        <span className="flex size-8 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100 transition group-hover:bg-brand-600 group-hover:text-white">
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-3 font-display text-3xl font-extrabold text-ink">
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-500">{sub}</p>
    </Link>
  );
}

function StatLine({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-none last:pb-0">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-bold text-ink">{value}</dd>
    </div>
  );
}