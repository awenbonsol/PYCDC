"use client";

import { useActionState } from "react";
import { Clock, Loader2, ShieldCheck, Ticket, Trash2 } from "lucide-react";

import {
  revokeInviteAction,
  type StaffActionState,
} from "@/lib/actions/staff";
import type { RegistrationInvite } from "@/lib/types";
import { cn, formatDateTimeLong } from "@/lib/utils";

import { CopyLinkButton } from "./copy-link-button";

const initialState: StaffActionState = {};

const STATUS_STYLES: Record<RegistrationInvite["status"], string> = {
  active: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100",
  expired: "bg-slate-100 text-slate-500 ring-1 ring-slate-200",
  used: "bg-brand-50 text-brand-700 ring-1 ring-brand-100",
  revoked: "bg-rose-50 text-rose-700 ring-1 ring-rose-100",
};

const STATUS_LABELS: Record<RegistrationInvite["status"], string> = {
  active: "Active",
  expired: "Expired",
  used: "Used",
  revoked: "Revoked",
};

export function InviteList({
  invites,
  baseUrl,
}: {
  invites: RegistrationInvite[];
  baseUrl: string;
}) {
  return (
    <section className="card mt-5 overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-3">
        <div className="flex items-center gap-2">
          <Ticket className="size-4 text-brand-600" />
          <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-600">
            Registration links
          </h2>
        </div>
        <p className="text-[11px] text-slate-400">
          {invites.length === 0
            ? "None created yet"
            : `${invites.length} recent ${invites.length === 1 ? "link" : "links"}`}
        </p>
      </div>

      {invites.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
            <Ticket className="size-5" />
          </span>
          <h3 className="mt-4 font-display text-base font-bold text-ink">
            No registration links yet
          </h3>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">
            Create a link above and send it to a staff member. They will use it
            to register an account and confirm the code sent to their email.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {invites.map((invite) => (
            <InviteRow key={invite.id} invite={invite} baseUrl={baseUrl} />
          ))}
        </ul>
      )}
    </section>
  );
}

function InviteRow({
  invite,
  baseUrl,
}: {
  invite: RegistrationInvite;
  baseUrl: string;
}) {
  const [state, formAction, pending] = useActionState(
    revokeInviteAction,
    initialState,
  );

  const url = `${baseUrl}/register?token=${invite.token}`;
  const isActive = invite.status === "active";

  return (
    <li className="px-5 py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-semibold text-ink">
              {invite.note || "Staff registration link"}
            </p>
            <span className="badge bg-slate-100 text-slate-600 ring-1 ring-slate-200">
              {invite.role === "admin" ? (
                <ShieldCheck className="size-3" />
              ) : null}
              {invite.role === "admin" ? "Admin" : "Staff"}
            </span>
            <span className={cn("badge", STATUS_STYLES[invite.status])}>
              {STATUS_LABELS[invite.status]}
            </span>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3" />
              {invite.status === "used" && invite.usedAt
                ? `Used ${formatDateTimeLong(invite.usedAt)}`
                : `Expires ${formatDateTimeLong(invite.expiresAt)}`}
            </span>
            <span>Created {formatDateTimeLong(invite.createdAt)}</span>
          </p>
        </div>

        {isActive && (
          <form
            action={formAction}
            onSubmit={(event) => {
              if (
                !window.confirm(
                  `Revoke this registration link${invite.note ? ` for ${invite.note}` : ""}? It will stop working immediately.`,
                )
              ) {
                event.preventDefault();
              }
            }}
            className="shrink-0"
          >
            <input type="hidden" name="id" value={invite.id} />
            <button
              type="submit"
              disabled={pending}
              className="btn-ghost px-2 py-1.5 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            >
              {pending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Trash2 className="size-3.5" />
              )}
              Revoke
            </button>
          </form>
        )}
      </div>

      {isActive && (
        <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            readOnly
            value={url}
            onFocus={(event) => event.currentTarget.select()}
            aria-label="Registration link"
            className="input min-w-0 flex-1 bg-slate-50 font-mono text-[11px]"
          />
          <CopyLinkButton url={url} />
        </div>
      )}

      {state.error && (
        <p role="alert" className="mt-2 text-xs font-medium text-rose-700">
          {state.error}
        </p>
      )}
    </li>
  );
}
