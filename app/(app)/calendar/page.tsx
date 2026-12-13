import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

import { CategoryManager } from "@/components/calendar/category-manager";
import { DayView } from "@/components/calendar/day-view";
import { MonthView } from "@/components/calendar/month-view";
import { NewActivityDialog } from "@/components/calendar/new-activity-dialog";
import { WeekView } from "@/components/calendar/week-view";
import { getStaffUser } from "@/lib/auth";
import {
  calendarHref,
  headingLabel,
  manilaDate,
  parseAnchor,
  parseView,
  shiftAnchor,
  visibleDays,
  weekdayOf,
} from "@/lib/calendar/range";
import { listActivityCategories, listCalendarOccurrences } from "@/lib/data/calendar";
import type { CalendarView } from "@/lib/calendar/range";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Calendar" };
export const dynamic = "force-dynamic";

function single(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

const VIEWS: Array<{ id: CalendarView; label: string }> = [
  { id: "month", label: "Month" },
  { id: "week", label: "Week" },
  { id: "day", label: "Day" },
];

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const view = parseView(single(params.view));
  const date = parseAnchor(single(params.date));
  const category = single(params.category) ?? "";
  const compose = single(params.compose);
  const manage = single(params.manage) === "categories";
  const days = visibleDays(view, date);
  const today = manilaDate();

  const [categories, items, user] = await Promise.all([
    listActivityCategories(),
    listCalendarOccurrences({
      start: days[0],
      end: days[days.length - 1],
      days,
      categoryId: category || undefined,
    }),
    getStaffUser(),
  ]);

  const canDelete = user?.role === "admin";
  const activeCategories = categories.filter((item) => item.isActive);
  const options = { category: category || undefined };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-600">
            Activities
          </p>
          <h1 className="mt-1 flex items-center gap-2 font-display text-2xl font-extrabold sm:text-3xl">
            <CalendarDays className="size-6 text-brand-500" />
            Calendar
          </h1>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-500">
            Repeating activity schedules with a category, venue, and attendance
            for each date.
          </p>
        </div>
        <NewActivityDialog
          categories={activeCategories}
          startsOn={date}
          weekdays={[weekdayOf(date)]}
          defaultOpen={compose === "activity"}
        />
      </div>

      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          <Link
            href={calendarHref(view, shiftAnchor(view, date, -1), options)}
            className="btn-secondary px-2.5"
            aria-label="Previous"
          >
            <ChevronLeft className="size-4" />
          </Link>
          <p className="min-w-40 text-center text-sm font-bold text-ink">
            {headingLabel(view, date)}
          </p>
          <Link
            href={calendarHref(view, shiftAnchor(view, date, 1), options)}
            className="btn-secondary px-2.5"
            aria-label="Next"
          >
            <ChevronRight className="size-4" />
          </Link>
          <Link href={calendarHref(view, today, options)} className="btn-ghost">
            Today
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-slate-100 p-1">
            {VIEWS.map((item) => (
              <Link
                key={item.id}
                href={calendarHref(item.id, date, options)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold",
                  view === item.id
                    ? "bg-white text-ink shadow-sm"
                    : "text-slate-500 hover:text-ink",
                )}
                aria-current={view === item.id ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </div>
          <CategoryManager
            categories={categories}
            canDelete={canDelete}
            defaultOpen={manage}
          />
        </div>
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        <Link
          href={calendarHref(view, date)}
          className={cn(
            "badge shrink-0 ring-1",
            category
              ? "bg-white text-slate-600 ring-slate-200"
              : "bg-brand-50 text-brand-800 ring-brand-100",
          )}
        >
          All
        </Link>
        {categories
          .filter((item) => item.isActive)
          .map((item) => (
            <Link
              key={item.id}
              href={calendarHref(view, date, { category: item.id })}
              className={cn(
                "badge shrink-0 ring-1",
                category === item.id
                  ? "bg-brand-50 text-brand-800 ring-brand-100"
                  : "bg-white text-slate-600 ring-slate-200",
              )}
            >
              {item.name}
            </Link>
          ))}
      </div>

      <div className="mt-4">
        {view === "month" && (
          <MonthView
            days={days}
            anchor={date}
            today={today}
            items={items}
            category={category || undefined}
          />
        )}
        {view === "week" && (
          <WeekView
            days={days}
            today={today}
            items={items}
            category={category || undefined}
          />
        )}
        {view === "day" && <DayView items={items} />}
      </div>
    </div>
  );
}
