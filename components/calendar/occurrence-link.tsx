import Link from "next/link";

import { categoryTone } from "@/lib/calendar/range";
import type { CalendarOccurrence } from "@/lib/types";
import { cn } from "@/lib/utils";

export function OccurrenceLink({
  item,
  compact = false,
}: {
  item: CalendarOccurrence;
  compact?: boolean;
}) {
  const href = `/calendar/activities/${item.id}?date=${item.date}`;
  const start = item.timeLabel.split(" – ")[0];

  return (
    <Link
      href={href}
      title={`Activity · ${item.timeLabel}${item.venue ? ` · ${item.venue}` : ""}`}
      className={cn(
        "block truncate rounded-md font-semibold ring-1 transition hover:brightness-95",
        compact ? "px-1.5 py-0.5 text-[11px]" : "px-2 py-1.5 text-xs",
        categoryTone(item.categoryColor),
      )}
    >
      <span className="font-medium opacity-70">{start}</span> {item.title}
    </Link>
  );
}
