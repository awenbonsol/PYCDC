import type {
  ActivitySchedule,
  CalendarOccurrence,
  CategoryColor,
  Weekday,
} from "@/lib/types";
import { WEEKDAYS } from "@/lib/types";

export const MANILA = "Asia/Manila";

export type CalendarView = "month" | "week" | "day";

const WEEKDAY_FROM_UTC: Weekday[] = [
  "sun",
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
];

export function manilaDate(input: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: MANILA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(input);
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00+08:00`);
  return !Number.isNaN(date.getTime()) && manilaDate(date) === value;
}

export function parseView(value: string | undefined): CalendarView {
  if (value === "week" || value === "day" || value === "month") return value;
  return "month";
}

export function parseAnchor(value: string | undefined): string {
  if (value && isIsoDate(value)) return value;
  return manilaDate();
}

export function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T12:00:00+08:00`);
  date.setUTCDate(date.getUTCDate() + days);
  return manilaDate(date);
}

export function weekdayOf(iso: string): Weekday {
  const date = new Date(`${iso}T12:00:00+08:00`);
  return WEEKDAY_FROM_UTC[date.getUTCDay()];
}

export function startOfWeek(iso: string): string {
  const index = WEEKDAYS.findIndex((day) => day.value === weekdayOf(iso));
  return addDays(iso, -index);
}

export function daysInMonth(iso: string): number {
  const year = Number(iso.slice(0, 4));
  const month = Number(iso.slice(5, 7));
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function monthGrid(anchor: string): string[] {
  const start = `${anchor.slice(0, 7)}-01`;
  const gridStart = startOfWeek(start);
  const end = addDays(start, daysInMonth(anchor) - 1);
  const gridEnd = addDays(startOfWeek(end), 6);
  const days: string[] = [];
  for (let cursor = gridStart; cursor <= gridEnd; cursor = addDays(cursor, 1)) {
    days.push(cursor);
    if (days.length > 42) break;
  }
  return days;
}

export function weekDays(anchor: string): string[] {
  const start = startOfWeek(anchor);
  return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

export function visibleDays(view: CalendarView, anchor: string): string[] {
  if (view === "day") return [anchor];
  if (view === "week") return weekDays(anchor);
  return monthGrid(anchor);
}

export function shiftAnchor(
  view: CalendarView,
  anchor: string,
  direction: -1 | 1,
): string {
  if (view === "day") return addDays(anchor, direction);
  if (view === "week") return addDays(anchor, direction * 7);
  const year = Number(anchor.slice(0, 4));
  const month = Number(anchor.slice(5, 7));
  const next = new Date(Date.UTC(year, month - 1 + direction, 1));
  const nextYear = next.getUTCFullYear();
  const nextMonth = next.getUTCMonth() + 1;
  const length = new Date(Date.UTC(nextYear, nextMonth, 0)).getUTCDate();
  const day = Math.min(Number(anchor.slice(8, 10)), length);
  return `${nextYear}-${String(nextMonth).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function manilaDayStart(iso: string): string {
  return new Date(`${iso}T00:00:00+08:00`).toISOString();
}

export function manilaDayEndExclusive(iso: string): string {
  return new Date(`${addDays(iso, 1)}T00:00:00+08:00`).toISOString();
}

export function combineManila(date: string, time: string): string {
  return new Date(`${date}T${time.slice(0, 5)}:00+08:00`).toISOString();
}

export function formatClock(value: string): string {
  const normalized = value.length === 5 ? `${value}:00` : value;
  const date = new Date(`2026-01-01T${normalized.slice(0, 8)}+08:00`);
  return date.toLocaleTimeString("en-PH", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: MANILA,
  });
}

export function formatTimestampClock(isoTimestamp: string): string {
  return new Date(isoTimestamp).toLocaleTimeString("en-PH", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: MANILA,
  });
}

export function manilaDateFromTimestamp(isoTimestamp: string): string {
  return manilaDate(new Date(isoTimestamp));
}

export function timeInputValue(isoTimestamp: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: MANILA,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(isoTimestamp));
  const hour = parts.find((part) => part.type === "hour")?.value ?? "00";
  const minute = parts.find((part) => part.type === "minute")?.value ?? "00";
  return `${hour}:${minute}`;
}

export function sortKeyFromTime(value: string): string {
  return value.slice(0, 5);
}

export function headingLabel(view: CalendarView, anchor: string): string {
  const date = new Date(`${anchor}T12:00:00+08:00`);
  if (view === "day") {
    return date.toLocaleDateString("en-PH", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: MANILA,
    });
  }
  if (view === "week") {
    const days = weekDays(anchor);
    const start = new Date(`${days[0]}T12:00:00+08:00`);
    const end = new Date(`${days[6]}T12:00:00+08:00`);
    const left = start.toLocaleDateString("en-PH", {
      month: "short",
      day: "numeric",
      timeZone: MANILA,
    });
    const right = end.toLocaleDateString("en-PH", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: MANILA,
    });
    return `${left} – ${right}`;
  }
  return date.toLocaleDateString("en-PH", {
    month: "long",
    year: "numeric",
    timeZone: MANILA,
  });
}

export function sameMonth(iso: string, anchor: string): boolean {
  return iso.slice(0, 7) === anchor.slice(0, 7);
}

export function weekdayLabel(iso: string): string {
  return new Date(`${iso}T12:00:00+08:00`).toLocaleDateString("en-PH", {
    weekday: "short",
    timeZone: MANILA,
  });
}

export function monthParam(iso: string): string {
  return iso.slice(0, 7);
}

export function parseMonth(value: string | undefined): string {
  if (value && /^\d{4}-\d{2}$/.test(value) && isIsoDate(`${value}-01`)) {
    return value;
  }
  return monthParam(manilaDate());
}

export function shiftMonth(month: string, direction: -1 | 1): string {
  return shiftAnchor("month", `${month}-01`, direction).slice(0, 7);
}

export function monthBounds(month: string): { start: string; end: string } {
  const start = `${month}-01`;
  return { start, end: addDays(start, daysInMonth(start) - 1) };
}

export function nextOccurrenceDate(
  startsOn: string,
  endsOn: string | null,
  weekdays: Weekday[],
  from: string,
): string | null {
  let cursor = from < startsOn ? startsOn : from;
  for (let step = 0; step < 370; step += 1) {
    if (endsOn && cursor > endsOn) return null;
    if (weekdays.includes(weekdayOf(cursor))) return cursor;
    cursor = addDays(cursor, 1);
  }
  return null;
}

export function scheduleRunsOn(
  schedule: Pick<ActivitySchedule, "startsOn" | "endsOn" | "weekdays">,
  iso: string,
): boolean {
  if (iso < schedule.startsOn) return false;
  if (schedule.endsOn && iso > schedule.endsOn) return false;
  return schedule.weekdays.includes(weekdayOf(iso));
}

function occurrenceBase(
  partial: Omit<CalendarOccurrence, "venue"> & { venue: string | null },
): CalendarOccurrence {
  return partial;
}

export function expandSchedules(
  schedules: ActivitySchedule[],
  days: string[],
): CalendarOccurrence[] {
  const items: CalendarOccurrence[] = [];
  for (const schedule of schedules) {
    for (const day of days) {
      if (!scheduleRunsOn(schedule, day)) continue;
      items.push(
        occurrenceBase({
          id: schedule.id,
          date: day,
          title: schedule.title,
          venue: schedule.venue,
          sortKey: sortKeyFromTime(schedule.startTime),
          timeLabel: `${formatClock(schedule.startTime)} – ${formatClock(schedule.endTime)}`,
          categoryId: schedule.categoryId,
          categoryName: schedule.categoryName,
          categoryColor: schedule.categoryColor,
        }),
      );
    }
  }
  return items;
}

export function categoryTone(color: CategoryColor | null): string {
  switch (color) {
    case "emerald":
      return "bg-emerald-50 text-emerald-800 ring-emerald-100";
    case "blush":
      return "bg-blush-50 text-blush-800 ring-blush-100";
    case "amber":
      return "bg-amber-50 text-amber-800 ring-amber-100";
    case "violet":
      return "bg-violet-50 text-violet-800 ring-violet-100";
    case "sky":
      return "bg-sky-50 text-sky-800 ring-sky-100";
    default:
      return "bg-brand-50 text-brand-800 ring-brand-100";
  }
}

export function categoryDot(color: CategoryColor | null): string {
  switch (color) {
    case "emerald":
      return "bg-emerald-500";
    case "blush":
      return "bg-blush-500";
    case "amber":
      return "bg-amber-500";
    case "violet":
      return "bg-violet-500";
    case "sky":
      return "bg-sky-500";
    default:
      return "bg-brand-500";
  }
}

export function calendarHref(
  view: CalendarView,
  date: string,
  options?: { category?: string; compose?: string; manage?: string },
): string {
  const params = new URLSearchParams({ view, date });
  if (options?.category) params.set("category", options.category);
  if (options?.compose) params.set("compose", options.compose);
  if (options?.manage) params.set("manage", options.manage);
  return `/calendar?${params.toString()}`;
}
