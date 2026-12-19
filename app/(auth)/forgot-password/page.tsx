import type { Metadata } from "next";

import { AuthCard } from "@/components/auth-card";
import { isSupabaseConfigured } from "@/lib/config";

import { ForgotPasswordForm } from "./forgot-form";

export const metadata: Metadata = { title: "Forgot password" };
export const dynamic = "force-dynamic";

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Reset your password"
      subtitle="Recover access to your PYCDC staff account with a code sent to your email."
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
      ) : (
        <ForgotPasswordForm />
      )}
    </AuthCard>
  );
}
