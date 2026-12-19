"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { Loader2, LogIn } from "lucide-react";

import { authenticate, type LoginState } from "./actions";

const initialState: LoginState = {};

export function LoginForm({
  enabled = true,
  initialNotice,
}: {
  enabled?: boolean;
  initialNotice?: string;
}) {
  const [state, dispatch, pending] = useActionState(
    authenticate,
    initialState,
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const notice = state.notice ?? initialNotice;

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(() => dispatch(new FormData(event.currentTarget)));
      }}
    >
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
          disabled={!enabled}
          placeholder="staff@pycdc.org"
          className="input"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="password"
            className="block text-sm font-medium text-slate-700"
          >
            Password
          </label>
          <Link
            href="/forgot-password"
            className="text-xs font-semibold text-brand-600 hover:text-brand-700"
          >
            Forgot password?
          </Link>
        </div>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          disabled={!enabled}
          placeholder="••••••••"
          className="input"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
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

      {notice && (
        <p
          role="status"
          className="rounded-xl bg-emerald-50 px-3 py-2 text-xs leading-relaxed font-medium text-emerald-800 ring-1 ring-emerald-100"
        >
          {notice}
        </p>
      )}

      <button
        type="submit"
        disabled={!enabled || pending}
        className="btn-primary w-full"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <LogIn className="size-4" />
        )}
        {pending ? "Signing in…" : "Sign in"}
      </button>

      <p className="text-[11px] leading-relaxed text-slate-400">
        New staff accounts are invite-only. Ask a PYCDC admin for a registration
        link.
      </p>
    </form>
  );
}
