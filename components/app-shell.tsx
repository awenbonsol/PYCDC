import { LogOut } from "lucide-react";

import { signOut } from "@/app/(app)/actions";
import { Brand } from "@/components/brand";
import { MobileNav, SidebarNav } from "@/components/nav";
import type { StaffUser } from "@/lib/types";
import { nameInitials } from "@/lib/utils";

export function AppShell({
  user,
  children,
}: {
  user: StaffUser;
  children: React.ReactNode;
}) {
  const roleLabel = user.role === "admin" ? "Administrator" : "Staff";
  const isAdmin = user.role === "admin";

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[272px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="px-5 pt-5 pb-6">
          <Brand />
        </div>

        <div className="flex-1 px-3">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Workspace
          </p>
          <SidebarNav isAdmin={isAdmin} />
        </div>

        <div className="space-y-3 p-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-brand-500 to-brand-700 text-xs font-bold text-white">
                {nameInitials(user.fullName)}
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-sm font-semibold text-ink">
                  {user.fullName}
                </span>
                <span className="block text-[11px] text-slate-500">{roleLabel}</span>
              </span>
            </div>
            <form action={signOut} className="mt-3">
              <button type="submit" className="btn-ghost w-full justify-start px-2.5">
                <LogOut className="size-4" />
                Sign out
              </button>
            </form>
          </div>
          <p className="px-1 text-[10px] leading-relaxed text-slate-400">
            Program PH0256 · Compassion Pilipinas partner · Pulong Yantok, Angat,
            Bulacan
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/85 px-4 py-3 backdrop-blur lg:px-8">
          <div className="lg:hidden">
            <Brand />
          </div>
          <div className="hidden items-center gap-2 text-sm lg:flex">
            <span className="font-semibold text-ink">PYCDC Staff Portal</span>
            <span className="text-slate-300">/</span>
            <span className="text-slate-500">Child profiles</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pr-3 pl-1 sm:flex">
              <span className="flex size-7 items-center justify-center rounded-full bg-brand-50 text-[10px] font-bold text-brand-700">
                {nameInitials(user.fullName)}
              </span>
              <span className="text-xs font-semibold text-slate-700">
                {user.fullName}
              </span>
            </span>
            <form action={signOut} className="lg:hidden">
              <button
                type="submit"
                className="btn-ghost px-2"
                aria-label="Sign out"
              >
                <LogOut className="size-4" />
              </button>
            </form>
          </div>
        </header>

        <div className="border-b border-slate-200 bg-white lg:hidden">
          <MobileNav isAdmin={isAdmin} />
        </div>

        <main className="flex-1 px-4 py-6 pb-16 sm:px-6 lg:px-8 lg:py-9">
          {children}
        </main>
      </div>
    </div>
  );
}
