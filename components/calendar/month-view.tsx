import Link from "next/link";

import { OccurrenceLink } from "@/components/calendar/occurrence-link";
import {
  calendarHref,
  sameMonth,
  type CalendarView,
} from "@/lib/calendar/range";
import { WEEKDAYS, type CalendarOccurrence } from "@/lib/types";
import { cn } from "@/lib/utils";

function grouped(items: CalendarOccurrence[]) {
  const map = new Map<string, CalendarOccurrence[]>();
  for (const item of items) {
    const list = map.get(item.date) ?? [];
    list.push(item);
    map.set(item.date, list);
  }
  return map;
}

export function MonthView({
  days,
  anchor,
  today,
  items,
  category,
}: {
  days: string[];
  anchor: string;
  today: string;
  items: CalendarOccurrence[];
  category?: string;
}) {
  const byDate = grouped(items);

  return (
    <div className="card overflow-hidden">
      <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/80">
        {WEEKDAYS.map((day) => (
          <div
            key={day.value}
            className="px-2 py-2 text-center text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400"
          >
            {day.label}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((day) => {
          const list = byDate.get(day) ?? [];
          const inMonth = sameMonth(day, anchor);
          const shown = list.slice(0, 3);
          const extra = list.length - shown.length;
          return (
            <div
              key={day}
              className={cn(
                "min-h-28 border-t border-r border-slate-100 p-1.5 sm:min-h-32",
                !inMonth && "bg-slate-50/70",
              )}
            >
              <Link
                href={calendarHref("day" as CalendarView, day, { category })}
                className={cn(
                  "inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold",
                  day === today
                    ? "bg-brand-500 text-white"
                    : inMonth
                      ? "text-ink hover:bg-slate-100"
                      : "text-slate-400 hover:bg-slate-100",
                )}
              >
                {Number(day.slice(8, 10))}
              </Link>
              <div className="mt-1 space-y-1">
                {shown.map((item) => (
                  <OccurrenceLink
                    key={`${item.id}-${item.date}`}
                    item={item}
                    compact
                  />
                ))}
                {extra > 0 && (
                  <Link
                    href={calendarHref("day", day, { category })}
                    className="block px-1 text-[10px] font-semibold text-slate-500 hover:text-brand-700"
                  >
                    +{extra} more
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
