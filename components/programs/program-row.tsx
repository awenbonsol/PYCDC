"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { Check, Loader2, Pencil, Trash2, X } from "lucide-react";

import {
  deleteProgramTrackAction,
  updateProgramTrackAction,
  type ProgramActionState,
} from "@/lib/actions/programs";
import type { ProgramTrack } from "@/lib/types";
import { cn } from "@/lib/utils";

const initialState: ProgramActionState = {};

export function ProgramRow({
  track,
  canManage,
}: {
  track: ProgramTrack;
  canManage: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(track.name);
  const [description, setDescription] = useState(track.description ?? "");
  const [isActive, setIsActive] = useState(track.isActive);
  const [updateState, updateDispatch, updating] = useActionState(
    updateProgramTrackAction,
    initialState,
  );
  const [deleteState, deleteAction, deleting] = useActionState(
    deleteProgramTrackAction,
    initialState,
  );

  useEffect(() => {
    if (updateState.ok) setEditing(false);
  }, [updateState]);

  function startEditing() {
    setName(track.name);
    setDescription(track.description ?? "");
    setIsActive(track.isActive);
    setEditing(true);
  }

  const used = track.childCount ?? 0;
  const error = updateState.error ?? deleteState.error;

  return (
    <li className="px-5 py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-ink">{track.name}</p>
            <span
              className={cn(
                "badge",
                track.isActive
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100"
                  : "bg-slate-100 text-slate-500 ring-1 ring-slate-200",
              )}
            >
              <span className="size-1.5 rounded-full bg-current opacity-70" />
              {track.isActive ? "Active" : "Inactive"}
            </span>
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
              {track.code}
            </code>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            {track.description || "No description yet."}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="mr-1 text-[11px] text-slate-400">
            {used} {used === 1 ? "child" : "children"}
          </span>
          {canManage && !editing && (
            <>
              <button
                type="button"
                onClick={startEditing}
                className="btn-ghost px-2 py-1.5 text-xs"
              >
                <Pencil className="size-3.5" />
                Edit
              </button>
              <form
                action={deleteAction}
                onSubmit={(event) => {
                  if (
                    !window.confirm(
                      `Delete “${track.name}”? This cannot be undone.`,
                    )
                  ) {
                    event.preventDefault();
                  }
                }}
              >
                <input type="hidden" name="code" value={track.code} />
                <button
                  type="submit"
                  disabled={used > 0 || deleting}
                  title={
                    used > 0
                      ? "In use by children — deactivate it instead"
                      : "Delete this track"
                  }
                  className="btn-ghost px-2 py-1.5 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:text-slate-300"
                >
                  {deleting ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="size-3.5" />
                  )}
                  Delete
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 ring-1 ring-rose-100"
        >
          {error}
        </p>
      )}

      {editing && (
        <form
          className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
          onSubmit={(event) => {
            event.preventDefault();
            startTransition(() =>
              updateDispatch(new FormData(event.currentTarget)),
            );
          }}
        >
          <input type="hidden" name="code" value={track.code} />
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`name-${track.code}`} className="label">
                Name
              </label>
              <input
                id={`name-${track.code}`}
                name="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                minLength={2}
                maxLength={60}
                className="input"
              />
            </div>
            <div>
              <label htmlFor={`description-${track.code}`} className="label">
                Description
              </label>
              <input
                id={`description-${track.code}`}
                name="description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={280}
                className="input"
              />
            </div>
          </div>

          <label className="mt-3 flex items-center gap-2 text-xs font-medium text-slate-600">
            <input
              type="checkbox"
              name="is_active"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="size-4 rounded border-slate-300 accent-brand-600"
            />
            Active — show this track in the onboarding form
          </label>

          {updateState.error && (
            <p className="mt-2 text-xs font-medium text-rose-700">
              {updateState.error}
            </p>
          )}

          <div className="mt-3 flex gap-2">
            <button
              type="submit"
              disabled={updating}
              className="btn-primary px-3 py-2 text-xs"
            >
              {updating ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Check className="size-3.5" />
              )}
              {updating ? "Saving…" : "Save changes"}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="btn-secondary px-3 py-2 text-xs"
            >
              <X className="size-3.5" />
              Cancel
            </button>
          </div>
        </form>
      )}
    </li>
  );
}
