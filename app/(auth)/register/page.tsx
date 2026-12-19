import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";

import { AuthCard } from "@/components/auth-card";
import { isSupabaseConfigured } from "@/lib/config";
import {
  inviteErrorMessage,
  parseInviteStatus,
  type InviteStatus,
} from "@/lib/registration";
import { createClient } from "@/lib/supabase/server";
import { formatDateTimeLong } from "@/lib/utils";

import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create staff account" };
export const dynamic = "force-dynamic";

function single(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const token = single(params.token)?.trim() ?? "";

  let status: InviteStatus = {
    valid: false,
    role: "staff",
    expiresAt: null,
    reason: "not_found",
  };

  if (isSupabaseConfigured && token) {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("registration_invite_status", {
      p_token: token,
    });
    if (!error) status = parseInviteStatus(data);
  }

  return (
    <AuthCard
      title="Create your PYCDC account"
      subtitle={
        status.valid
          ? `You’ve been invited as ${status.role === "admin" ? "an Administrator" : "Staff"}${
              status.expiresAt
                ? `. This link expires ${formatDateTimeLong(status.expiresAt)}.`
                : "."
            }`
          : "Staff registration is by invitation only."
      }
    >
      {!isSupabaseConfigured ? (
        <p
          role="alert"
          className="rounded-xl bg-amber-50 px-3 py-2.5 text-xs leading-relaxed font-medium text-amber-800 ring-1 ring-amber-100"
        >
          Supabase is not configured. Add{" "}
          <code className="font-semibold">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code className="font-semibold">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
          to <code className="font-semibold">.env.local</code>, then rebuild
          the app.
        </p>
      ) : !status.valid ? (
        <div>
          <span className="flex size-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
            <ShieldAlert className="size-5" />
          </span>
          <h2 className="mt-4 font-display text-base font-bold text-ink">
            This link can&apos;t be used
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
            {inviteErrorMessage(status.reason)}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/login" className="btn-secondary">
              Back to sign in
            </Link>
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-slate-400">
            Registration links are created by PYCDC admins inside the staff
            portal. If you already have an account, sign in instead.
          </p>
        </div>
      ) : (
        <RegisterForm
          token={token}
          role={status.role}
          expiresAt={status.expiresAt}
        />
      )}
    </AuthCard>
  );
}
