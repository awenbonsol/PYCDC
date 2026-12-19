"use client";

import { startTransition, useActionState, useState } from "react";
import { Loader2 } from "lucide-react";

import {
  createScheduleAction,
  updateScheduleAction,
  type CalendarActionState,
} from "@/lib/actions/calendar";
import type { ActivityCategory, Weekday } from "@/lib/types";
import { WEEKDAYS } from "@/lib/types";

const initialState: CalendarActionState = {};

const DEFAULT_WEEKDAYS: Weekday[] = ["mon", "tue", "wed", "thu", "fri"];

export function ScheduleForm({
  categories,
  defaults,
  submitLabel,
  embedded = false,
}: {
  categories: ActivityCategory[];
  defaults?: {
    id?: string;
    title?: string;
    categoryId?: string;
    description?: string;
    venue?: string;
    startTime?: string;
    endTime?: string;
    weekdays?: Weekday[];
    startsOn?: string;
    endsOn?: string;
  };
  submitLabel: string;
  embedded?: boolean;
}) {
  const action = defaults?.id ? updateScheduleAction : createScheduleAction;
  const [state, dispatch, pending] = useActionState(action, initialState);
  const [title, setTitle] = useState(defaults?.title ?? "");
  const [categoryId, setCategoryId] = useState(defaults?.categoryId ?? "");
  const [description, setDescription] = useState(defaults?.description ?? "");
  const [venue, setVenue] = useState(defaults?.venue ?? "");
  const [startTime, setStartTime] = useState(defaults?.startTime ?? "10:00");
  const [endTime, setEndTime] = useState(defaults?.endTime ?? "11:00");
  const [weekdays, setWeekdays] = useState<Weekday[]>(() =>
    defaults?.weekdays?.length ? defaults.weekdays : DEFAULT_WEEKDAYS,
  );
  const [startsOn, setStartsOn] = useState(defaults?.startsOn ?? "");
  const [endsOn, setEndsOn] = useState(defaults?.endsOn ?? "");

  function toggleWeekday(day: Weekday, checked: boolean) {
    setWeekdays((previous) =>
      checked
        ? previous.includes(day)
          ? previous
          : [...previous, day]
        : previous.filter((value) => value !== day),
    );
  }

  return (
    <form
      className={embedded ? undefined : "card p-5"}
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(() => dispatch(new FormData(event.currentTarget)));
      }}
    >
      {defaults?.id && <input type="hidden" name="id" value={defaults.id} />}
      {!embedded && (
        <>
          <h2 className="font-display text-sm font-bold text-ink">
            {defaults?.id ? "Edit activity schedule" : "New activity"}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            A schedule repeats on the days you pick. Editing it updates every
            date in the range.
          </p>
        </>
      )}

      {categories.length === 0 ? (
        <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-amber-100">
          Add an activity category before creating a schedule.
        </p>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="activity-title" className="label">
              Title
            </label>
            <input
              id="activity-title"
              name="title"
              required
              minLength={2}
              maxLength={80}
              className="input"
              placeholder="Feeding program"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="activity-category" className="label">
              Category
            </label>
            <select
              id="activity-category"
              name="category_id"
              required
              className="input"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
            >
              <option value="" disabled>
                Choose a category
              </option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                  {category.isActive ? "" : " (inactive)"}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="activity-venue" className="label">
              Venue
            </label>
            <input
              id="activity-venue"
              name="venue"
              maxLength={120}
              className="input"
              placeholder="PYCDC center"
              value={venue}
              onChange={(event) => setVenue(event.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="activity-description" className="label">
              Description <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="activity-description"
              name="description"
              rows={2}
              maxLength={500}
              className="input"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="activity-start" className="label">
              Start time
            </label>
            <input
              id="activity-start"
              name="start_time"
              type="time"
              required
              className="input"
              value={startTime}
              onChange={(event) => setStartTime(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="activity-end" className="label">
              End time
            </label>
            <input
              id="activity-end"
              name="end_time"
              type="time"
              required
              className="input"
              value={endTime}
              onChange={(event) => setEndTime(event.target.value)}
            />
          </div>
          <fieldset className="sm:col-span-2">
            <legend className="label">Repeats on</legend>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((day) => (
                <label
                  key={day.value}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 has-[:checked]:border-brand-300 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-800"
                >
                  <input
                    type="checkbox"
                    name="weekdays"
                    value={day.value}
                    checked={weekdays.includes(day.value)}
                    onChange={(event) =>
                      toggleWeekday(day.value, event.target.checked)
                    }
                    className="accent-brand-600"
                  />
                  {day.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="activity-starts" className="label">
              First date
            </label>
            <input
              id="activity-starts"
              name="starts_on"
              type="date"
              required
              className="input"
              value={startsOn}
              onChange={(event) => setStartsOn(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="activity-ends" className="label">
              Last date <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="activity-ends"
              name="ends_on"
              type="date"
              className="input"
              value={endsOn}
              onChange={(event) => setEndsOn(event.target.value)}
            />
            <p className="hint">Leave blank to keep the schedule open-ended.</p>
          </div>
        </div>
      )}

      {state.error && (
        <p
          role="alert"
          className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 ring-1 ring-rose-100"
        >
          {state.error}
        </p>
      )}
      {state.ok && (
        <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 ring-1 ring-emerald-100">
          Activity saved.
        </p>
      )}

      {categories.length > 0 && (
        <button type="submit" disabled={pending} className="btn-primary mt-4">
          {pending && <Loader2 className="size-4 animate-spin" />}
          {pending ? "Saving…" : submitLabel}
        </button>
      )}
    </form>
  );
}
