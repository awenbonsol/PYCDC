"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useState } from "react";
import {
  Clock,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  UserPlus,
} from "lucide-react";

import { normalizeOtpCode, OTP_MAX_LENGTH } from "@/lib/otp";
import type { Role } from "@/lib/types";
import { formatDateTimeLong } from "@/lib/utils";

import {
  resendRegistrationCode,
  startRegistration,
  verifyRegistration,
  type ResendRegistrationState,
  type StartRegistrationState,
  type VerifyRegistrationState,
} from "./actions";

const startInitial: StartRegistrationState = {};
const verifyInitial: VerifyRegistrationState = {};
const resendInitial: ResendRegistrationState = {};

type Details = { email: string; fullName: string };

export function RegisterForm({
  token,
  role,
  expiresAt,
}: {
  token: string;
  role: Role;
  expiresAt: string | null;
}) {
  const [details, setDetails] = useState<Details | null>(null);

  if (details) {
    return (
      <VerifyStep
        token={token}
        email={details.email}
        fullName={details.fullName}
      />
    );
  }

  return (
    <DetailsStep
      token={token}
      role={role}
      expiresAt={expiresAt}
      onSent={setDetails}
    />
  );
}

function DetailsStep({
  token,
  role,
  expiresAt,
  onSent,
}: {
  token: string;
  role: Role;
  expiresAt: string | null;
  onSent: (details: Details) => void;
}) {
  const [state, dispatch, pending] = useActionState(
    startRegistration,
    startInitial,
  );
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    if (state.pendingVerification) onSent(state.pendingVerification);
  }, [state.pendingVerification, onSent]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="badge bg-brand-50 text-brand-700 ring-1 ring-brand-100">
          {role === "admin" ? (
            <ShieldCheck className="size-3.5" />
          ) : (
            <UserPlus className="size-3.5" />
          )}
          {role === "admin" ? "Administrator" : "Staff"} invitation
        </span>
        {expiresAt && (
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
            <Clock className="size-3" />
            Link expires {formatDateTimeLong(expiresAt)}
          </span>
        )}
      </div>

      <form
        className="mt-4 space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          startTransition(() => dispatch(new FormData(event.currentTarget)));
        }}
      >
        <input type="hidden" name="token" value={token} />

        <div>
          <label htmlFor="full_name" className="label">
            Full name
          </label>
          <input
            id="full_name"
            name="full_name"
            type="text"
            autoComplete="name"
            required
            minLength={2}
            maxLength={120}
            placeholder="Juan Dela Cruz"
            className="input"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
          />
        </div>

        <div>
          <label htmlFor="email" className="label">
            Email address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="staff@pycdc.org"
            className="input"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="password" className="label">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              placeholder="At least 8 characters"
              className="input"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="confirm_password" className="label">
              Confirm password
            </label>
            <input
              id="confirm_password"
              name="confirm_password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              placeholder="Repeat password"
              className="input"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </div>
        </div>

        {state.error && (
          <p
            role="alert"
            className="rounded-xl bg-rose-50 px-3 py-2 text-xs leading-relaxed font-medium text-rose-700 ring-1 ring-rose-100"
          >
            {state.error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="btn-primary w-full"
        >
          {pending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <KeyRound className="size-4" />
          )}
          {pending ? "Sending code…" : "Send confirmation code"}
        </button>

        <p className="text-[11px] leading-relaxed text-slate-400">
          We&apos;ll email you a verification code. Enter it on the next step to
          confirm your email address and activate your account.
        </p>
      </form>
    </div>
  );
}

function VerifyStep({
  token,
  email,
  fullName,
}: {
  token: string;
  email: string;
  fullName: string;
}) {
  const [state, dispatch, pending] = useActionState(
    verifyRegistration,
    verifyInitial,
  );
  const [code, setCode] = useState("");

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-brand-50/80 px-3.5 py-3 text-xs leading-relaxed text-brand-900 ring-1 ring-brand-100">
        <p className="font-bold">Check your email</p>
        <p className="mt-1">
          We sent a confirmation code to{" "}
          <span className="font-semibold">{email}</span>. Enter it below to
          finish creating your account.
        </p>
      </div>

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          startTransition(() => dispatch(new FormData(event.currentTarget)));
        }}
      >
        <input type="hidden" name="token" value={token} />
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="full_name" value={fullName} />

        <div>
          <label htmlFor="code" className="label">
            Confirmation code
          </label>
          <input
            id="code"
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={OTP_MAX_LENGTH}
            required
            placeholder="Enter code"
            className="input text-center font-mono text-lg tracking-[0.35em]"
            value={code}
            onChange={(event) => setCode(normalizeOtpCode(event.target.value))}
          />
        </div>

        {state.error && (
          <p
            role="alert"
            className="rounded-xl bg-rose-50 px-3 py-2 text-xs leading-relaxed font-medium text-rose-700 ring-1 ring-rose-100"
          >
            {state.error}
          </p>
        )}

        <button type="submit" disabled={pending} className="btn-primary w-full">
          {pending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <ShieldCheck className="size-4" />
          )}
          {pending ? "Verifying…" : "Confirm & create account"}
        </button>
      </form>

      <ResendCodeForm email={email} />

      <p className="border-t border-slate-100 pt-4 text-[11px] leading-relaxed text-slate-400">
        Wrong email address?{" "}
        <Link
          href={`/register?token=${encodeURIComponent(token)}`}
          className="font-semibold text-brand-600 hover:text-brand-700"
        >
          Start over
        </Link>
        .
      </p>
    </div>
  );
}

function ResendCodeForm({ email }: { email: string }) {
  const [state, formAction, pending] = useActionState(
    resendRegistrationCode,
    resendInitial,
  );

  return (
    <form
      action={formAction}
      className="border-t border-slate-100 pt-4"
    >
      <input type="hidden" name="email" value={email} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-500">
          Didn&apos;t get the email? Check spam or send a new code.
        </p>
        <button
          type="submit"
          disabled={pending}
          className="btn-ghost px-2.5 py-1.5 text-xs"
        >
          {pending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <RefreshCw className="size-3.5" />
          )}
          {pending ? "Sending…" : "Resend code"}
        </button>
      </div>

      {state.error && (
        <p role="alert" className="mt-2 text-xs font-medium text-rose-700">
          {state.error}
        </p>
      )}
      {state.notice && (
        <p role="status" className="mt-2 text-xs font-medium text-emerald-800">
          {state.notice}
        </p>
      )}
    </form>
  );
}
