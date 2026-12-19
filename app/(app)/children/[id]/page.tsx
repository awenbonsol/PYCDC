import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  HeartPulse,
  Home,
  MapPin,
  Pencil,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
  Users,
} from "lucide-react";

import { ChildAvatar } from "@/components/children/child-avatar";
import { DeleteChildButton } from "@/components/children/delete-child-button";
import { getStaffUser } from "@/lib/auth";
import { listChildCalendarHistory } from "@/lib/data/calendar";
import { getChild } from "@/lib/data/children";
import { getProgramTrack } from "@/lib/data/programs";
import {
  formatDate,
  formatDateTime,
  getAge,
  programBadgeClass,
  statusBadgeClass,
  statusLabel,
} from "@/lib/utils";

export const metadata: Metadata = { title: "Child profile" };
export const dynamic = "force-dynamic";

export default async function ChildProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const child = await getChild(id);

  if (!child) notFound();

  const [programTrack, history, user] = await Promise.all([
    getProgramTrack(child.program),
    listChildCalendarHistory(child.id),
    getStaffUser(),
  ]);
  const programTitle = programTrack?.name ?? child.program;

  const age = getAge(child.birthdate);
  const created = query.created === "1";
  const updated = query.updated === "1";
  const canDelete = Boolean(user?.hasStaffProfile) && user?.role === "admin";

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/children"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-brand-700"
        >
          <ArrowLeft className="size-3.5" />
          Back to children
        </Link>
        <div className="flex flex-wrap items-start gap-2">
          <Link
            href={`/children/${child.id}/edit`}
            className="btn-secondary px-3 py-2 text-xs"
          >
            <Pencil className="size-3.5" />
            Edit profile
          </Link>
          {canDelete && (
            <DeleteChildButton
              childId={child.id}
              childName={`${child.firstName} ${child.lastName}`}
            />
          )}
        </div>
      </div>

      {created && (
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          <p>
            <span className="font-semibold">Profile created.</span>{" "}
            {child.firstName} is now on the PYCDC roster with code{" "}
            <span className="font-semibold">{child.code}</span>.
          </p>
        </div>
      )}

      {updated && (
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          <p>
            <span className="font-semibold">Profile updated.</span> The
            changes are saved.
          </p>
        </div>
      )}

      <section className="card mt-4 overflow-hidden">
        <div className="h-20 bg-linear-to-r from-brand-600 via-brand-500 to-blush-400" />
        <div className="px-5 pb-5 sm:px-6">
          <div className="flex flex-col gap-4 sm:-mt-10 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <ChildAvatar
                child={child}
                size="xl"
                className="ring-4 ring-white"
              />
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`badge ${programBadgeClass(child.program)}`}>
                    {programTitle}
                  </span>
                  <span className={`badge ${statusBadgeClass(child.status)}`}>
                    <span className="size-1.5 rounded-full bg-current opacity-70" />
                    {statusLabel(child.status)}
                  </span>
                </div>
                <h1 className="mt-1.5 font-display text-2xl font-extrabold sm:text-3xl">
                  {child.firstName} {child.lastName}
                </h1>
                <p className="mt-0.5 text-xs font-semibold tracking-wide text-slate-400">
                  {child.code}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pb-1">
              <Meta icon={CalendarDays} label={age !== null ? `${age} years old` : "Age unknown"} />
              <Meta icon={User} label={child.sex === "male" ? "Male" : "Female"} />
              <Meta icon={Home} label={child.family?.barangay ?? "No barangay"} />
            </div>
          </div>
        </div>
      </section>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <section className="card p-5 sm:p-6">
            <SectionTitle icon={User} title="Personal information" />
            <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <InfoRow label="Birthdate" value={formatDate(child.birthdate)} />
              <InfoRow
                label="Age"
                value={age !== null ? `${age} years old` : "—"}
              />
              <InfoRow
                label="Sex"
                value={child.sex === "male" ? "Male" : "Female"}
              />
              <InfoRow label="PYCDC code" value={child.code} mono />
              <InfoRow label="School" value={child.school ?? "Not recorded"} />
              <InfoRow
                label="Grade level"
                value={child.gradeLevel ?? "Not recorded"}
              />
              <InfoRow
                label="Enrolled"
                value={formatDate(child.enrolledAt)}
              />
              <InfoRow
                label="Profile created"
                value={formatDateTime(child.createdAt)}
              />
            </dl>
          </section>

          <section className="card p-5 sm:p-6">
            <SectionTitle icon={Users} title="Family & household" />
            {child.family ? (
              <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                <InfoRow
                  label="Guardian"
                  value={child.family.guardianName}
                />
                <InfoRow
                  label="Relationship"
                  value={child.family.relationship}
                />
                <InfoRow
                  label="Contact number"
                  value={child.family.contact ?? "Not recorded"}
                />
                <InfoRow
                  label="Barangay"
                  value={child.family.barangay ?? "Not recorded"}
                />
                <InfoRow
                  label="Household size"
                  value={
                    child.family.householdSize
                      ? `${child.family.householdSize} people`
                      : "Not recorded"
                  }
                />
                <InfoRow
                  label="Monthly income"
                  value={child.family.incomeBracket ?? "Not recorded"}
                />
              </dl>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                No family record was attached to this profile.
              </p>
            )}
          </section>

          <section className="card p-5 sm:p-6">
            <SectionTitle icon={HeartPulse} title="Health record" />
            {child.health ? (
              <div className="mt-4 space-y-4">
                <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                  <InfoRow
                    label="Blood type"
                    value={child.health.bloodType ?? "Not recorded"}
                  />
                  <InfoRow
                    label="Allergies"
                    value={child.health.allergies ?? "None recorded"}
                  />
                </dl>
                <div className="rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200/70">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    Notes for staff
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    {child.health.notes ?? "No additional health notes."}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                No health information has been recorded for this child.
              </p>
            )}
            <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-slate-400">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
              Confidential — visible to authorized PYCDC staff only.
            </p>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="card p-5">
            <SectionTitle icon={GraduationCap} title="Program track" />
            <p className="mt-3 text-sm font-semibold text-ink">
              {programTitle}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {programTrack?.description ??
                "No description yet. Add one under Program tracks to explain this track here."}
            </p>
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2.5 text-xs text-brand-800 ring-1 ring-brand-100">
              <Phone className="size-3.5 shrink-0" />
              <span className="truncate">
                {child.family?.contact ?? "No contact number yet"}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-slate-600 ring-1 ring-slate-200/70">
              <MapPin className="size-3.5 shrink-0" />
              <span className="truncate">
                {child.family?.barangay
                  ? `${child.family.barangay}, Angat, Bulacan`
                  : "Barangay not recorded"}
              </span>
            </div>
          </section>

          <section className="card p-5">
            <SectionTitle icon={CalendarDays} title="Activity attendance" />
            {history.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                No attendance yet. It shows up here after staff mark this child
                for an activity.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {history.map((item) => (
                  <li key={`${item.id}-${item.date}`}>
                    <Link
                      href={item.href}
                      className="block rounded-xl bg-slate-50 px-3 py-2.5 ring-1 ring-slate-200/70 transition hover:bg-brand-50 hover:ring-brand-100"
                    >
                      <span className="block text-xs font-semibold text-ink">
                        {item.title}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-slate-500">
                        {formatDate(item.date)} · {item.status}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-5">
            <SectionTitle icon={Sparkles} title="Next up" />
            <ul className="mt-3 space-y-3">
              <NextItem
                title="Growth measurements"
                body="Height and weight trends will roll into the program dashboard with Feature 3."
              />
            </ul>
          </section>

          <div className="rounded-2xl border border-brand-100 bg-brand-50/70 p-4 text-[11px] leading-relaxed text-brand-900/80">
            <p className="flex items-center gap-1.5 font-bold text-brand-900">
              <ShieldCheck className="size-3.5" />
              Child protection
            </p>
            <p className="mt-1.5">
              Handle this profile with care. Do not share photos or identifying
              details outside authorized PYCDC communication channels.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Meta({
  icon: Icon,
  label,
}: {
  icon: typeof CalendarDays;
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
      <Icon className="size-3.5 text-slate-400" />
      {label}
    </span>
  );
}

function SectionTitle({
  icon: Icon,
  title,
}: {
  icon: typeof User;
  title: string;
}) {
  return (
    <h2 className="flex items-center gap-2 font-display text-sm font-bold text-ink">
      <span className="flex size-7 items-center justify-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-100">
        <Icon className="size-3.5" />
      </span>
      {title}
    </h2>
  );
}

function InfoRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
        {label}
      </dt>
      <dd
        className={
          mono
            ? "mt-0.5 font-mono text-sm font-medium text-slate-700"
            : "mt-0.5 text-sm font-medium text-slate-700"
        }
      >
        {value}
      </dd>
    </div>
  );
}

function NextItem({ title, body }: { title: string; body: string }) {
  return (
    <li className="rounded-xl border border-dashed border-slate-200 p-3">
      <p className="text-xs font-semibold text-slate-700">{title}</p>
      <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{body}</p>
    </li>
  );
}
