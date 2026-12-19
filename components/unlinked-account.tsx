import { LogOut, ShieldAlert } from "lucide-react";

import { signOut } from "@/app/(app)/actions";
import { Brand } from "@/components/brand";
import type { StaffUser } from "@/lib/types";

export function UnlinkedAccount({ user }: { user: StaffUser }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-surface px-4 py-10">
      <div className="w-full max-w-xl">
        <div className="mb-6 flex items-center justify-between">
          <Brand />
          <form action={signOut}>
            <button type="submit" className="btn-ghost px-2.5">
              <LogOut className="size-4" />
              Sign out
            </button>
          </form>
        </div>

        <div className="card p-6 sm:p-8">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-100">
            <ShieldAlert className="size-5" />
          </span>
          <h1 className="mt-4 font-display text-xl font-extrabold">
            Your account isn&apos;t registered as PYCDC staff
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            You&apos;re signed in as{" "}
            <span className="font-semibold text-ink">{user.email}</span>, but
            there is no active staff profile linked to this login. Staff
            registration is invite-only.
          </p>

          <div className="mt-4 rounded-xl bg-brand-50/70 p-3.5 text-xs leading-relaxed text-brand-900 ring-1 ring-brand-100">
            Ask a PYCDC admin to create a registration link for you from{" "}
            <span className="font-semibold">Staff access</span>, then sign out
            and register using that link. If you are setting up the first
            admin, link your account from the Supabase dashboard as described
            in the README.
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <a href="/children" className="btn-primary">
              Check again
            </a>
            <form action={signOut}>
              <button type="submit" className="btn-secondary">
                Sign out and use another account
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
