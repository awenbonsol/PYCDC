"use client";

import { useActionState, useState } from "react";
import {
  Loader2,
  LogIn,
  ShieldCheck,
  User,
  UserPlus,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

import { authenticate, type LoginState } from "./actions";

const initialState: LoginState = {};

type Mode = "signin" | "signup";
type Role = "staff" | "admin";

const ALLOWED_MODES: readonly Mode[] = ["signin", "signup"];
const ALLOWED_ROLES: readonly Role[] = ["staff", "admin"];

function sanitizeMode(value: string): Mode {
  return ALLOWED_MODES.includes(value as Mode) ? (value as Mode) : "signin";
}

function sanitizeRole(value: string): Role {
  return ALLOWED_ROLES.includes(value as Role) ? (value as Role) : "staff";
}

export function LoginForm({ enabled = true }: { enabled?: boolean }) {
  const [mode, setMode] = useState<Mode>("signin");
  const [role, setRole] = useState<Role>("staff");

  const safeMode = sanitizeMode(mode);
  const safeRole = sanitizeRole(role);

  return (
    <div>
      <div
        role="tablist"
        aria-label="Account action"
        className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
      >
        <TabButton
          active={safeMode === "signin"}
          onClick={() => setMode("signin")}
        >
          Sign in
        </TabButton>
        <TabButton
          active={safeMode === "signup"}
          onClick={() => setMode("signup")}
        >
          Create account
        </TabButton>
      </div>

      <div className="mt-4">
        <p className="label">
          {safeMode === "signin" ? "Sign in as" : "Create account as"}
        </p>
        <div
          role="group"
          aria-label="Account role"
          className="grid grid-cols-2 gap-2"
        >
          <RoleButton
            active={safeRole === "staff"}
            onClick={() => setRole("staff")}
            icon={User}
            label="Staff"
            hint="Profiles"
          />
          <RoleButton
            active={safeRole === "admin"}
            onClick={() => setRole("admin")}
            icon={ShieldCheck}
            label="Admin"
            hint="Full access"
          />
        </div>
      </div>

      <AuthFields
        key={`${safeMode}-${safeRole}`}
        mode={safeMode}
        role={safeRole}
        enabled={enabled}
      />
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "rounded-lg px-3 py-2 text-xs font-bold transition",
        active
          ? "bg-white text-ink shadow-sm ring-1 ring-slate-200"
          : "text-slate-500 hover:text-slate-700",
      )}
    >
      {children}
    </button>
  );
}

function RoleButton({
  active,
  onClick,
  icon: Icon,
  label,
  hint,
}: {
  active: boolean;
  onClick: () => void;
  icon: LucideIcon;
  label: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex items-start gap-2 rounded-xl border px-3 py-2.5 text-left transition",
        active
          ? "border-brand-500 bg-brand-50 ring-1 ring-brand-200"
          : "border-slate-200 bg-white hover:border-slate-300",
      )}
    >
      <Icon
        className={cn(
          "mt-0.5 size-4 shrink-0",
          active ? "text-brand-600" : "text-slate-400",
        )}
      />
      <span className="min-w-0">
        <span
          className={cn(
            "block text-xs font-bold",
            active ? "text-brand-700" : "text-slate-600",
          )}
        >
          {label}
        </span>
        <span className="block truncate text-[10px] text-slate-400">
          {hint}
        </span>
      </span>
    </button>
  );
}

function AuthFields({
  mode,
  role,
  enabled,
}: {
  mode: Mode;
  role: Role;
  enabled: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    authenticate,
    initialState,
  );
  const isSignup = mode === "signup";

  return (
    <form action={formAction} className="mt-4 space-y-4">
      <input
        type="hidden"
        name="mode"
        value={mode}
        readOnly
        aria-label="Authentication mode"
      />
      <input
        type="hidden"
        name="role"
        value={role}
        readOnly
        aria-label="Selected account role"
      />

      {isSignup && (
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
            disabled={!enabled}
            placeholder="Juan Dela Cruz"
            className="input"
          />
        </div>
      )}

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
        />
      </div>

      <div>
        <label htmlFor="password" className="label">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={isSignup ? "new-password" : "current-password"}
          required
          minLength={8}
          disabled={!enabled}
          placeholder={isSignup ? "At least 8 characters" : "••••••••"}
          className="input"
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

      {state.notice && (
        <p
          role="status"
          className="rounded-xl bg-emerald-50 px-3 py-2 text-xs leading-relaxed font-medium text-emerald-800 ring-1 ring-emerald-100"
        >
          {state.notice}
        </p>
      )}

      <button
        type="submit"
        disabled={!enabled || pending}
        className="btn-primary w-full"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : isSignup ? (
          <UserPlus className="size-4" />
        ) : (
          <LogIn className="size-4" />
        )}
        {pending
          ? isSignup
            ? "Creating account…"
            : "Signing in…"
          : isSignup
            ? "Create account"
            : "Sign in"}
      </button>

      {isSignup && (
        <p className="text-[11px] leading-relaxed text-slate-400">
          Anyone who can reach this page can create{" "}
          {role === "admin" ? "an admin" : "a staff"} account. Disable public
          sign-ups in Supabase (or remove this tab) before exposing the portal
          outside the center.
        </p>
      )}
    </form>
  );
}