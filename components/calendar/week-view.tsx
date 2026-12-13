import Link from "next/link";

import { OccurrenceLink } from "@/components/calendar/occurrence-link";
import { calendarHref, weekdayLabel } from "@/lib/calendar/range";
import type { CalendarOccurrence } from "@/lib/types";
import { cn } from "@/lib/utils";

export function WeekView({
  days,
  today,
  items,
  category,
}: {
  days: string[];
  today: string;
  items: CalendarOccurrence[];
  category?: string;
}) {
  return (
    <div className="grid gap-3 md:grid-cols-7">
      {days.map((day) => {
        const list = items.filter((item) => item.date === day);
        return (
          <section
            key={day}
            className={cn(
              "card min-h-48 p-3",
              day === today && "ring-2 ring-brand-200",
            )}
          >
            <Link
              href={calendarHref("day", day, { category })}
              className="block"
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                {weekdayLabel(day)}
              </p>
              <p
                className={cn(
                  "mt-0.5 font-display text-lg font-extrabold",
                  day === today ? "text-brand-600" : "text-ink",
                )}
              >
                {Number(day.slice(8, 10))}
              </p>
            </Link>
            <div className="mt-3 space-y-1.5">
              {list.length === 0 ? (
                <p className="text-[11px] text-slate-400">Nothing scheduled</p>
              ) : (
                list.map((item) => (
                  <OccurrenceLink
                    key={`${item.id}-${item.date}`}
                    item={item}
                  />
                ))
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
