"use client";

import { useActionState, useMemo, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";

import {
  deleteAttendanceAction,
  setAttendanceAction,
  type CalendarActionState,
} from "@/lib/actions/calendar";
import type { ActivityAttendanceRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

const initialState: CalendarActionState = {};

export function AttendancePanel({
  scheduleId,
  occursOn,
  records,
  children,
  canDelete,
}: {
  scheduleId: string;
  occursOn: string;
  records: ActivityAttendanceRecord[];
  children: Array<{ id: string; code: string; name: string }>;
  canDelete: boolean;
}) {
  const [query, setQuery] = useState("");
  const byChild = new Map(records.map((record) => [record.childId, record]));
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return children.filter((child) => {
      if (!needle) return true;
      return (
        child.name.toLowerCase().includes(needle) ||
        child.code.toLowerCase().includes(needle)
      );
    });
  }, [children, query]);

  return (
    <section className="card overflow-hidden">
      <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3">
        <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
          Attendance
        </h2>
        <p className="mt-1 text-[11px] text-slate-400">
          {records.filter((record) => record.status === "attended").length} attended
          · {records.filter((record) => record.status === "absent").length} absent
        </p>
      </div>
      <div className="border-b border-slate-100 px-5 py-3">
        <label htmlFor="attendance-search" className="label">
          Find a child
        </label>
        <input
          id="attendance-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search name or code"
          className="input"
        />
      </div>
      {visible.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-slate-500">
          No active children match that search.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {visible.map((child) => (
            <AttendanceRow
              key={child.id}
              scheduleId={scheduleId}
              occursOn={occursOn}
              child={child}
              record={byChild.get(child.id)}
              canDelete={canDelete}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function AttendanceRow({
  scheduleId,
  occursOn,
  child,
  record,
  canDelete,
}: {
  scheduleId: string;
  occursOn: string;
  child: { id: string; code: string; name: string };
  record?: ActivityAttendanceRecord;
  canDelete: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    setAttendanceAction,
    initialState,
  );
  const [deleteState, deleteAction, deleting] = useActionState(
    deleteAttendanceAction,
    initialState,
  );

  return (
    <li className="px-5 py-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-ink">{child.name}</p>
          <p className="text-[11px] text-slate-400">{child.code}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <MarkButton
            action={formAction}
            pending={pending}
            scheduleId={scheduleId}
            occursOn={occursOn}
            childId={child.id}
            status="attended"
            active={record?.status === "attended"}
          />
          <MarkButton
            action={formAction}
            pending={pending}
            scheduleId={scheduleId}
            occursOn={occursOn}
            childId={child.id}
            status="absent"
            active={record?.status === "absent"}
          />
          {canDelete && record && (
            <form action={deleteAction}>
              <input type="hidden" name="id" value={record.id} />
              <button
                type="submit"
                disabled={deleting}
                className="btn-ghost px-2 py-1.5 text-rose-600 hover:bg-rose-50"
                aria-label={`Clear attendance for ${child.name}`}
              >
                {deleting ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Trash2 className="size-3.5" />
                )}
              </button>
            </form>
          )}
        </div>
      </div>
      {(state.error || deleteState.error) && (
        <p className="mt-2 text-xs font-medium text-rose-700">
          {state.error ?? deleteState.error}
        </p>
      )}
    </li>
  );
}

function MarkButton({
  action,
  pending,
  scheduleId,
  occursOn,
  childId,
  status,
  active,
}: {
  action: (formData: FormData) => void;
  pending: boolean;
  scheduleId: string;
  occursOn: string;
  childId: string;
  status: "attended" | "absent";
  active: boolean;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="schedule_id" value={scheduleId} />
      <input type="hidden" name="occurs_on" value={occursOn} />
      <input type="hidden" name="child_id" value={childId} />
      <input type="hidden" name="status" value={status} />
      <button
        type="submit"
        disabled={pending}
        className={cn(
          "rounded-xl px-3 py-1.5 text-xs font-semibold ring-1 transition",
          status === "attended"
            ? active
              ? "bg-emerald-600 text-white ring-emerald-600"
              : "bg-white text-emerald-700 ring-emerald-200 hover:bg-emerald-50"
            : active
              ? "bg-slate-700 text-white ring-slate-700"
              : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50",
        )}
      >
        {status === "attended" ? "Attended" : "Absent"}
      </button>
    </form>
  );
}
