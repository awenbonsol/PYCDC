"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

import { ScheduleForm } from "@/components/calendar/schedule-form";
import type { ActivityCategory, Weekday } from "@/lib/types";

export function NewActivityDialog({
  categories,
  startsOn,
  weekdays,
  defaultOpen = false,
}: {
  categories: ActivityCategory[];
  startsOn: string;
  weekdays: Weekday[];
  defaultOpen?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!defaultOpen) return;
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, [defaultOpen]);

  return (
    <>
      <button
        type="button"
        className="btn-primary"
        onClick={() => dialogRef.current?.showModal()}
      >
        New activity
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="new-activity-title"
        className="fixed top-1/2 left-1/2 m-0 w-[min(40rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white p-0 text-slate-700 shadow-xl backdrop:bg-slate-900/40"
        onClick={(event) => {
          if (event.target === dialogRef.current) dialogRef.current?.close();
        }}
        onClose={() => {
          const url = new URL(window.location.href);
          if (url.searchParams.get("compose") !== "activity") return;
          url.searchParams.delete("compose");
          window.history.replaceState(null, "", url);
        }}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 id="new-activity-title" className="font-display text-base font-bold text-ink">
              New activity
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              A schedule repeats on the days you pick.
            </p>
          </div>
          <button
            type="button"
            className="btn-ghost px-2 py-1.5"
            aria-label="Close"
            onClick={() => dialogRef.current?.close()}
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="max-h-[min(36rem,calc(100dvh-8rem))] overflow-y-auto px-5 py-4">
          <ScheduleForm
            embedded
            categories={categories}
            defaults={{ startsOn, weekdays }}
            submitLabel="Save activity"
          />
        </div>
      </dialog>
    </>
  );
}
