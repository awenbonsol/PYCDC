import { LogOut, ShieldAlert } from "lucide-react";

import { signOut } from "@/app/(app)/actions";
import { Brand } from "@/components/brand";
import type { StaffUser } from "@/lib/types";

function escapeSql(value: string) {
  return value.replace(/'/g, "''");
}

export function UnlinkedAccount({ user }: { user: StaffUser }) {
  const email = escapeSql(user.email);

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
            Your account isn&apos;t linked to a staff profile
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            You&apos;re signed in as{" "}
            <span className="font-semibold text-ink">{user.email}</span>, but
            there is no active row in{" "}
            <code className="font-semibold">public.staff_profiles</code> for
            this user. Row-level security treats that as “not staff”, so saving
            a child or family is blocked.
          </p>

          <p className="mt-4 text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
            Run this once in the Supabase SQL editor
          </p>
          <pre className="mt-2 overflow-x-auto rounded-xl bg-slate-900 p-4 text-[11px] leading-relaxed text-slate-100">
{`insert into public.staff_profiles (id, full_name, role)
select id, 'Your Name', 'admin'
from auth.users
where email = '${email}'
on conflict (id) do update
  set role = 'admin', is_active = true;`}
          </pre>

          <p className="mt-4 text-xs leading-relaxed text-slate-500">
            Replace <code className="font-semibold">&apos;Your Name&apos;</code>{" "}
            with the real staff name, then reload this page. The role only
            controls deletes and editing health records — both{" "}
            <code>staff</code> and <code>admin</code> can onboard children.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <a href="/children" className="btn-primary">
              Reload
            </a>
            <form action={signOut}>
              <button type="submit" className="btn-secondary">
                Sign out and use another account
              </button>
            </form>
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-slate-400">
          The SQL editor is in your Supabase dashboard → SQL Editor → New query.
        </p>
      </div>
    </div>
  );
}
