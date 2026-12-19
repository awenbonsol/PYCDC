"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Layers3,
  LayoutDashboard,
  Users,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  available: boolean;
  hint?: string;
};

const ITEMS: NavItem[] = [
  {
    href: "/children",
    label: "Children",
    icon: Users,
    available: true,
    hint: "Profiles & onboarding",
  },
  {
    href: "/programs",
    label: "Program tracks",
    icon: Layers3,
    available: true,
    hint: "Onboarding options",
  },
  {
    href: "/calendar",
    label: "Calendar",
    icon: CalendarDays,
    available: true,
    hint: "Activities",
  },
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    available: true,
    hint: "Admin & program overview",
  },
];

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="space-y-1">
      {ITEMS.map((item) => (
        <NavLink
          key={item.href}
          item={item}
          active={pathname === item.href || pathname.startsWith(`${item.href}/`)}
        />
      ))}
    </nav>
  );
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;

  if (!item.available) {
    return (
      <div
        aria-disabled="true"
        className="flex cursor-default items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-400"
        title={`${item.label} — coming with ${item.hint}`}
      >
        <Icon className="size-4.5 shrink-0" />
        <span className="flex-1 font-medium">{item.label}</span>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
          Soon
        </span>
      </div>
    );
  }

  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
        active
          ? "bg-brand-50 font-semibold text-brand-700 ring-1 ring-brand-100"
          : "font-medium text-slate-600 hover:bg-slate-50 hover:text-ink",
      )}
    >
      <Icon
        className={cn("size-4.5 shrink-0", active ? "text-brand-600" : "text-slate-400")}
      />
      <span className="flex-1">{item.label}</span>
      {active && <span className="size-1.5 rounded-full bg-brand-500" />}
    </Link>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="flex items-center gap-1 overflow-x-auto px-2 py-2 lg:hidden"
    >
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const active =
          item.available &&
          (pathname === item.href || pathname.startsWith(`${item.href}/`));
        const base =
          "flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold";
        if (!item.available) {
          return (
            <span
              key={item.href}
              className={cn(base, "cursor-default text-slate-400")}
            >
              <Icon className="size-4" />
              {item.label}
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] uppercase text-slate-400">
                Soon
              </span>
            </span>
          );
        }
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              base,
              active
                ? "bg-brand-50 text-brand-700 ring-1 ring-brand-100"
                : "text-slate-600",
            )}
          >
            <Icon className="size-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
