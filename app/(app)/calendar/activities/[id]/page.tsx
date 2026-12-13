import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin } from "lucide-react";

import { AttendancePanel } from "@/components/calendar/attendance-panel";
import { DeleteRecord } from "@/components/calendar/delete-record";
import { ScheduleForm } from "@/components/calendar/schedule-form";
import { deleteScheduleAction } from "@/lib/actions/calendar";
import { getStaffUser } from "@/lib/auth";
import {
  formatClock,
  isIsoDate,
  manilaDate,
  nextOccurrenceDate,
  scheduleRunsOn,
  weekdayLabel,
} from "@/lib/calendar/range";
import {
  getActivitySchedule,
  listActivityAttendance,
  listActivityCategories,
} from "@/lib/data/calendar";
import { listChildren } from "@/lib/data/children";
import { WEEKDAYS } from "@/lib/types";
import { formatDate, fullName } from "@/lib/utils";

export const metadata: Metadata = { title: "Activity" };
export const dynamic = "force-dynamic";

function single(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ActivityDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const schedule = await getActivitySchedule(id);
  if (!schedule) notFound();

  const requested = single(query.date);
  const fallback =
    nextOccurrenceDate(
      schedule.startsOn,
      schedule.endsOn,
      schedule.weekdays,
      manilaDate(),
    ) ?? schedule.startsOn;
  const date =
    requested && isIsoDate(requested) ? requested : fallback;
  const runs = scheduleRunsOn(schedule, date);

  const [categories, attendance, children, user] = await Promise.all([
    listActivityCategories(),
    runs ? listActivityAttendance(schedule.id, date) : Promise.resolve([]),
    listChildren({ status: "active" }),
    getStaffUser(),
  ]);
  const canDelete = user?.role === "admin";
  const dayNames = WEEKDAYS.filter((day) =>
    schedule.weekdays.includes(day.value),
  )
    .map((day) => day.label)
    .join(", ");

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        href={`/calendar?view=day&date=${date}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-brand-700"
      >
        <ArrowLeft className="size-3.5" />
        Back to calendar
      </Link>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-600">
            Activity · {schedule.categoryName}
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-ink">
            {schedule.title}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            {dayNames} · {formatClock(schedule.startTime)} –{" "}
            {formatClock(schedule.endTime)}
            {schedule.endsOn
              ? ` · until ${formatDate(schedule.endsOn)}`
              : " · ongoing"}
          </p>
          {schedule.venue && (
            <p className="mt-1 inline-flex items-center gap-1 text-sm text-slate-500">
              <MapPin className="size-3.5" />
              {schedule.venue}
            </p>
          )}
          {schedule.description && (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              {schedule.description}
            </p>
          )}
        </div>
        {canDelete && (
          <DeleteRecord
            action={deleteScheduleAction}
            id={schedule.id}
            label="Delete activity"
            confirm={`Delete “${schedule.title}” and its attendance?`}
          />
        )}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <ScheduleForm
          categories={categories.filter(
            (category) =>
              category.isActive || category.id === schedule.categoryId,
          )}
          defaults={{
            id: schedule.id,
            title: schedule.title,
            categoryId: schedule.categoryId,
            description: schedule.description ?? "",
            venue: schedule.venue ?? "",
            startTime: schedule.startTime,
            endTime: schedule.endTime,
            weekdays: schedule.weekdays,
            startsOn: schedule.startsOn,
            endsOn: schedule.endsOn ?? "",
          }}
          submitLabel="Save schedule"
        />

        <div className="space-y-4">
          <form action={`/calendar/activities/${schedule.id}`} className="card p-5">
            <label htmlFor="attendance-date" className="label">
              Attendance date
            </label>
            <div className="flex gap-2">
              <input
                id="attendance-date"
                name="date"
                type="date"
                defaultValue={date}
                className="input"
              />
              <button type="submit" className="btn-secondary">
                Show
              </button>
            </div>
            <p className="hint">
              {weekdayLabel(date)}, {formatDate(date)}
              {runs ? "" : " — this activity does not run that day."}
            </p>
          </form>

          {runs ? (
            <AttendancePanel
              scheduleId={schedule.id}
              occursOn={date}
              records={attendance}
              canDelete={canDelete}
              children={children.map((child) => ({
                id: child.id,
                code: child.code,
                name: fullName(child.firstName, child.lastName),
              }))}
            />
          ) : (
            <div className="card px-5 py-8 text-sm text-slate-500">
              Pick a {dayNames || "scheduled"} date to mark who attended.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
