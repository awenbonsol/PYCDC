import Link from "next/link";
import { MapPin } from "lucide-react";

import { categoryDot } from "@/lib/calendar/range";
import type { CalendarOccurrence } from "@/lib/types";

export function DayView({ items }: { items: CalendarOccurrence[] }) {
  if (items.length === 0) {
    return (
      <div className="card px-6 py-14 text-center">
        <h2 className="font-display text-base font-bold text-ink">
          Nothing on this day
        </h2>
        <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-500">
          Add an activity schedule for this date.
        </p>
      </div>
    );
  }

  return (
    <ul className="card divide-y divide-slate-100">
      {items.map((item) => (
        <li key={`${item.id}-${item.date}`}>
          <Link
            href={`/calendar/activities/${item.id}?date=${item.date}`}
            className="flex gap-4 px-5 py-4 transition hover:bg-slate-50"
          >
            <span
              className={`mt-1.5 size-2.5 shrink-0 rounded-full ${categoryDot(item.categoryColor)}`}
            />
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-ink">{item.title}</span>
                <span className="text-xs text-slate-500">{item.categoryName}</span>
              </span>
              <span className="mt-1 block text-sm text-slate-600">{item.timeLabel}</span>
              {item.venue && (
                <span className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin className="size-3.5" />
                  {item.venue}
                </span>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
