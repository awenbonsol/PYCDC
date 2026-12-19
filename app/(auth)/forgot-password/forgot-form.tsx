"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { KeyRound, Loader2, Mail, RefreshCw } from "lucide-react";

import { normalizeOtpCode, OTP_MAX_LENGTH } from "@/lib/otp";
import {
  requestResetCode,
  resendResetCode,
  resetPasswordWithCode,
  type RequestResetState,
  type ResendResetState,
  type ResetPasswordState,
} from "./actions";

const requestInitial: RequestResetState = {};
const resetInitial: ResetPasswordState = {};
const resendInitial: ResendResetState = {};

export function ForgotPasswordForm() {
  const [email, setEmail] = useState<string | null>(null);

  if (email) {
    return <ResetStep email={email} onBack={() => setEmail(null)} />;
  }

  return <RequestStep onSent={setEmail} />;
}

function RequestStep({ onSent }: { onSent: (email: string) => void }) {
  const [state, dispatch, pending] = useActionState(
    requestResetCode,
    requestInitial,
  );
  const [email, setEmail] = useState("");

  useEffect(() => {
    if (state.sentTo) onSent(state.sentTo);
  }, [state.sentTo, onSent]);

  return (
    <div>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          startTransition(() => dispatch(new FormData(event.currentTarget)));
        }}
      >
        <div>
          <label htmlFor="reset-email" className="label">
            Email address
          </label>
          <input
            id="reset-email"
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
            <Mail className="size-4" />
          )}
          {pending ? "Sending code…" : "Send reset code"}
        </button>

        <p className="text-[11px] leading-relaxed text-slate-400">
          We&apos;ll email a verification code if an account exists for that
          address. You&apos;ll enter the code here to choose a new password.
        </p>
      </form>
    </div>
  );
}

function ResetStep({
  email,
  onBack,
}: {
  email: string;
  onBack: () => void;
}) {
  const [state, dispatch, pending] = useActionState(
    resetPasswordWithCode,
    resetInitial,
  );
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-brand-50/80 px-3.5 py-3 text-xs leading-relaxed text-brand-900 ring-1 ring-brand-100">
        <p className="font-bold">Check your email</p>
        <p className="mt-1">
          If an account exists for <span className="font-semibold">{email}</span>,
          we sent a reset code. Enter it below with your new password.
        </p>
      </div>

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          startTransition(() => dispatch(new FormData(event.currentTarget)));
        }}
      >
        <input type="hidden" name="email" value={email} />

        <div>
          <label htmlFor="reset-code" className="label">
            Reset code
          </label>
          <input
            id="reset-code"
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

        <div>
          <label htmlFor="new-password" className="label">
            New password
          </label>
          <input
            id="new-password"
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
          <label htmlFor="confirm-new-password" className="label">
            Confirm new password
          </label>
          <input
            id="confirm-new-password"
            name="confirm_password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="Repeat new password"
            className="input"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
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
            <KeyRound className="size-4" />
          )}
          {pending ? "Updating password…" : "Update password"}
        </button>
      </form>

      <ResendResetForm email={email} />

      <button
        type="button"
        onClick={onBack}
        className="w-full border-t border-slate-100 pt-4 text-left text-[11px] font-semibold text-brand-600 hover:text-brand-700"
      >
        Use a different email address
      </button>
    </div>
  );
}

function ResendResetForm({ email }: { email: string }) {
  const [state, formAction, pending] = useActionState(
    resendResetCode,
    resendInitial,
  );

  return (
    <form action={formAction} className="border-t border-slate-100 pt-4">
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
