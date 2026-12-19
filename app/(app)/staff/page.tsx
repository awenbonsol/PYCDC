import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Info, ShieldCheck, UserCheck, UserCog, Users } from "lucide-react";

import { InviteCreateForm } from "@/components/staff/invite-create-form";
import { InviteList } from "@/components/staff/invite-list";
import { getStaffUser } from "@/lib/auth";
import {
  listRegistrationInvites,
  listStaffMembers,
} from "@/lib/data/staff";
import { formatDateTimeLong } from "@/lib/utils";

export const metadata: Metadata = { title: "Staff access" };
export const dynamic = "force-dynamic";

async function resolveBaseUrl() {
  const store = await headers();
  const host = store.get("x-forwarded-host") ?? store.get("host");
  if (!host) return "";
  const proto =
    store.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.0.0.1")
      ? "http"
      : "https");
  return `${proto}://${host}`;
}

export default async function StaffPage() {
  const user = await getStaffUser();
  if (!user) redirect("/login");
  if (!user.hasStaffProfile || user.role !== "admin") {
    redirect("/dashboard");
  }

  const [staff, invites, baseUrl] = await Promise.all([
    listStaffMembers(),
    listRegistrationInvites(),
    resolveBaseUrl(),
  ]);

  const activeInvites = invites.filter((invite) => invite.status === "active");

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-600">
            Administration
          </p>
          <h1 className="mt-1 flex items-center gap-2 font-display text-2xl font-extrabold sm:text-3xl">
            <UserCog className="size-6 text-brand-500" />
            Staff access
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500">
            Public registration is closed. Create a one-time, expiring link
            here and send it to a staff member so they can register their own
            account and sign in.
          </p>
        </div>
        <span className="badge shrink-0 self-start bg-white text-slate-600 ring-1 ring-slate-200 sm:self-auto">
          {staff.length} {staff.length === 1 ? "account" : "accounts"} ·{" "}
          {activeInvites.length} active{" "}
          {activeInvites.length === 1 ? "link" : "links"}
        </span>
      </div>

      <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-brand-100 bg-brand-50/70 px-4 py-3 text-xs leading-relaxed text-brand-900">
        <Info className="mt-0.5 size-4 shrink-0 text-brand-600" />
        <p>
          Links expire automatically and can only be used once. The person who
          registers must confirm the code sent to their email before their
          account becomes active.
        </p>
      </div>

      <InviteCreateForm baseUrl={baseUrl} invites={invites} />

      <InviteList invites={invites} baseUrl={baseUrl} />

      <section className="card mt-5 overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-3">
          <div className="flex items-center gap-2">
            <Users className="size-4 text-brand-600" />
            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-600">
              Staff accounts
            </h2>
          </div>
          <p className="text-[11px] text-slate-400">Role & access status</p>
        </div>

        <ul className="divide-y divide-slate-100">
          {staff.map((member) => (
            <li
              key={member.id}
              className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <UserCheck className="mt-0.5 size-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {member.fullName}
                    {member.id === user.id && (
                      <span className="ml-2 text-[10px] font-semibold uppercase tracking-wide text-brand-600">
                        You
                      </span>
                    )}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    {member.email || "Email not recorded"} · joined{" "}
                    {formatDateTimeLong(member.createdAt)}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={
                    member.role === "admin"
                      ? "badge bg-brand-50 text-brand-800 ring-1 ring-brand-100"
                      : "badge bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                  }
                >
                  {member.role === "admin" ? (
                    <ShieldCheck className="size-3" />
                  ) : null}
                  {member.role === "admin" ? "Administrator" : "Staff"}
                </span>
                <span
                  className={
                    member.isActive
                      ? "badge bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100"
                      : "badge bg-rose-50 text-rose-700 ring-1 ring-rose-100"
                  }
                >
                  {member.isActive ? "Active" : "Disabled"}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
