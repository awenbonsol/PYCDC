"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { CircleCheck, Loader2, Plus, UserPlus } from "lucide-react";

import {
  createInviteAction,
  type StaffActionState,
} from "@/lib/actions/staff";
import { INVITE_EXPIRY_OPTIONS } from "@/lib/registration";
import type { RegistrationInvite, Role } from "@/lib/types";
import { formatDateTimeLong } from "@/lib/utils";

import { CopyLinkButton } from "./copy-link-button";

const initialState: StaffActionState = {};

export function InviteCreateForm({
  baseUrl,
  invites,
}: {
  baseUrl: string;
  invites: RegistrationInvite[];
}) {
  const [state, dispatch, pending] = useActionState(
    createInviteAction,
    initialState,
  );
  const [note, setNote] = useState("");
  const [role, setRole] = useState<Role>("staff");
  const [expiry, setExpiry] = useState("24h");
  const [lastCreatedToken, setLastCreatedToken] = useState<string | null>(null);

  const createdToken = state.created?.token ?? null;
  useEffect(() => {
    if (createdToken && createdToken !== lastCreatedToken) {
      setNote("");
      setRole("staff");
      setExpiry("24h");
      setLastCreatedToken(createdToken);
    }
  }, [createdToken, lastCreatedToken]);

  const createdInvite = createdToken
    ? invites.find((invite) => invite.token === createdToken)
    : null;
  const showCreated = Boolean(
    state.created && createdInvite && createdInvite.status === "active",
  );
  const createdUrl =
    showCreated && createdToken
      ? `${baseUrl}/register?token=${createdToken}`
      : null;

  return (
    <section className="card mt-5 p-5">
      <div className="flex items-center gap-2">
        <span className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-100">
          <UserPlus className="size-4" />
        </span>
        <div>
          <h2 className="text-sm font-bold text-ink">
            Create a registration link
          </h2>
          <p className="text-[11px] text-slate-500">
            Send this one-time link to a staff member. It expires automatically
            and stops working after they register.
          </p>
        </div>
      </div>

      <form
        className="mt-4"
        onSubmit={(event) => {
          event.preventDefault();
          startTransition(() => dispatch(new FormData(event.currentTarget)));
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
          <div>
            <label htmlFor="invite-note" className="label">
              Note <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="invite-note"
              name="note"
              maxLength={120}
              placeholder="For Teacher Ana"
              className="input"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>

          <div>
            <label htmlFor="invite-role" className="label">
              Role
            </label>
            <select
              id="invite-role"
              name="role"
              className="input"
              value={role}
              onChange={(event) =>
                setRole(event.target.value === "admin" ? "admin" : "staff")
              }
            >
              <option value="staff">Staff</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div>
            <label htmlFor="invite-expiry" className="label">
              Link expires in
            </label>
            <select
              id="invite-expiry"
              name="expiry"
              className="input"
              value={expiry}
              onChange={(event) => setExpiry(event.target.value)}
            >
              {INVITE_EXPIRY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" disabled={pending} className="btn-primary sm:mb-px">
            {pending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Plus className="size-4" />
            )}
            {pending ? "Creating…" : "Create link"}
          </button>
        </div>
      </form>

      {state.error && (
        <p
          role="alert"
          className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 ring-1 ring-rose-100"
        >
          {state.error}
        </p>
      )}

      {showCreated && state.created && createdInvite && createdUrl && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
          <div className="flex items-start gap-2.5">
            <CircleCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-emerald-800">
                Registration link ready
                {createdInvite.note ? ` for ${createdInvite.note}` : ""}
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-700">
                {createdInvite.role === "admin" ? "Admin" : "Staff"} access ·
                expires {formatDateTimeLong(createdInvite.expiresAt)} (Philippine time)
              </p>
              <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  readOnly
                  value={createdUrl}
                  onFocus={(event) => event.currentTarget.select()}
                  aria-label="New registration link"
                  className="input min-w-0 flex-1 bg-white font-mono text-[11px]"
                />
                <CopyLinkButton url={createdUrl} />
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
