"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { Layers3, Loader2, Plus } from "lucide-react";

import {
  createProgramTrackAction,
  type ProgramActionState,
} from "@/lib/actions/programs";
import type { ProgramTrack } from "@/lib/types";

const initialState: ProgramActionState = {};

export function ProgramCreateForm({ tracks }: { tracks: ProgramTrack[] }) {
  const [state, dispatch, pending] = useActionState(
    createProgramTrackAction,
    initialState,
  );
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (state.createdCode) {
      setName("");
      setDescription("");
    }
  }, [state.createdCode]);

  const createdTrack = state.createdCode
    ? tracks.find((track) => track.code === state.createdCode)
    : null;
  const showSuccess = Boolean(createdTrack?.isActive);

  return (
    <form
      className="card mt-5 p-5"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(() => dispatch(new FormData(event.currentTarget)));
      }}
    >
      <div className="flex items-center gap-2">
        <span className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-100">
          <Layers3 className="size-4" />
        </span>
        <div>
          <h2 className="text-sm font-bold text-ink">Add a program track</h2>
          <p className="text-[11px] text-slate-500">
            It appears in the onboarding dropdown as soon as it&apos;s active.
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] sm:items-end">
        <div>
          <label htmlFor="track-name" className="label">
            Name
          </label>
          <input
            id="track-name"
            name="name"
            required
            minLength={2}
            maxLength={60}
            className="input"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div>
          <label htmlFor="track-description" className="label">
            Description <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <input
            id="track-description"
            name="description"
            maxLength={280}
            placeholder="Weekly sessions at the PYCDC center"
            className="input"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="btn-primary sm:mb-px"
        >
          {pending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Plus className="size-4" />
          )}
          {pending ? "Adding…" : "Add track"}
        </button>
      </div>

      {state.error && (
        <p
          role="alert"
          className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 ring-1 ring-rose-100"
        >
          {state.error}
        </p>
      )}
      {showSuccess && (
        <p
          role="status"
          className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 ring-1 ring-emerald-100"
        >
          Track added. It&apos;s available in the onboarding form now.
        </p>
      )}
    </form>
  );
}
