"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
import { Loader2, Pencil, Plus, Tags, Trash2, X } from "lucide-react";

import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
  type CalendarActionState,
} from "@/lib/actions/calendar";
import type { ActivityCategory, CategoryColor } from "@/lib/types";
import { CATEGORY_COLORS } from "@/lib/types";
import { categoryDot } from "@/lib/calendar/range";
import { cn } from "@/lib/utils";

const initialState: CalendarActionState = {};

export function CategoryManager({
  categories,
  canDelete,
  defaultOpen = false,
}: {
  categories: ActivityCategory[];
  canDelete: boolean;
  defaultOpen?: boolean;
}) {
  const [state, dispatch, pending] = useActionState(
    createCategoryAction,
    initialState,
  );
  const [name, setName] = useState("");
  const [color, setColor] = useState<CategoryColor>("brand");
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (state.ok) {
      setName("");
      setColor("brand");
    }
  }, [state]);

  useEffect(() => {
    if (!defaultOpen) return;
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, [defaultOpen]);

  return (
    <>
      <button
        type="button"
        className="btn-ghost"
        onClick={() => dialogRef.current?.showModal()}
      >
        <Tags className="size-4" />
        Categories
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="categories-title"
        className="fixed top-1/2 left-1/2 m-0 w-[min(40rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white p-0 text-slate-700 shadow-xl backdrop:bg-slate-900/40"
        onClick={(event) => {
          if (event.target === dialogRef.current) dialogRef.current?.close();
        }}
        onClose={() => {
          const url = new URL(window.location.href);
          if (url.searchParams.get("manage") !== "categories") return;
          url.searchParams.delete("manage");
          window.history.replaceState(null, "", url);
        }}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 id="categories-title" className="font-display text-base font-bold text-ink">
              Activity categories
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Group activities on the calendar. Inactive categories stay on existing schedules.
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
        <div className="max-h-[min(36rem,calc(100dvh-8rem))] overflow-y-auto">
      <form
        className="grid gap-3 border-b border-slate-100 p-5 sm:grid-cols-[1fr_auto_auto] sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          startTransition(() => dispatch(new FormData(event.currentTarget)));
        }}
      >
        <div>
          <label htmlFor="category-name" className="label">
            Name
          </label>
          <input
            id="category-name"
            name="name"
            required
            minLength={2}
            maxLength={40}
            className="input"
            placeholder="Feeding"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div>
          <label htmlFor="category-color" className="label">
            Color
          </label>
          <select
            id="category-color"
            name="color"
            className="input"
            value={color}
            onChange={(event) => setColor(event.target.value as CategoryColor)}
          >
            {CATEGORY_COLORS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
          Add
        </button>
        {state.error && (
          <p role="alert" className="text-xs font-medium text-rose-700 sm:col-span-3">
            {state.error}
          </p>
        )}
      </form>
      {categories.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-slate-500">
          No categories yet. Add one so activities can be grouped on the calendar.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {categories.map((category) => (
            <CategoryRow
              key={category.id}
              category={category}
              canDelete={canDelete}
            />
          ))}
        </ul>
      )}
        </div>
      </dialog>
    </>
  );
}

function CategoryRow({
  category,
  canDelete,
}: {
  category: ActivityCategory;
  canDelete: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [color, setColor] = useState<CategoryColor>(category.color);
  const [isActive, setIsActive] = useState(category.isActive);
  const [updateState, updateDispatch, updating] = useActionState(
    updateCategoryAction,
    initialState,
  );
  const [deleteState, deleteAction, deleting] = useActionState(
    deleteCategoryAction,
    initialState,
  );

  useEffect(() => {
    if (updateState.ok) setEditing(false);
  }, [updateState.ok]);

  function startEditing() {
    setName(category.name);
    setColor(category.color);
    setIsActive(category.isActive);
    setEditing(true);
  }

  const error = updateState.error ?? deleteState.error;

  if (editing) {
    return (
      <li className="px-5 py-4">
        <form
          className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end"
          onSubmit={(event) => {
            event.preventDefault();
            startTransition(() =>
              updateDispatch(new FormData(event.currentTarget)),
            );
          }}
        >
          <input type="hidden" name="id" value={category.id} />
          <div>
            <label className="label" htmlFor={`name-${category.id}`}>
              Name
            </label>
            <input
              id={`name-${category.id}`}
              name="name"
              required
              minLength={2}
              maxLength={40}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor={`color-${category.id}`}>
              Color
            </label>
            <select
              id={`color-${category.id}`}
              name="color"
              value={color}
              onChange={(event) => setColor(event.target.value as CategoryColor)}
              className="input"
            >
              {CATEGORY_COLORS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600">
            <input
              type="checkbox"
              name="is_active"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="accent-brand-600"
            />
            Active
          </label>
          <div className="flex gap-2 sm:col-span-3">
            <button type="submit" disabled={updating} className="btn-primary">
              {updating ? "Saving…" : "Save"}
            </button>
            <button type="button" onClick={() => setEditing(false)} className="btn-secondary">
              Cancel
            </button>
          </div>
          {error && <p className="text-xs font-medium text-rose-700 sm:col-span-3">{error}</p>}
        </form>
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
      <div className="flex min-w-0 items-center gap-2">
        <span className={cn("size-2.5 rounded-full", categoryDot(category.color))} />
        <span className="truncate text-sm font-semibold text-ink">{category.name}</span>
        {!category.isActive && (
          <span className="badge bg-slate-100 text-slate-500 ring-1 ring-slate-200">
            Inactive
          </span>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={startEditing}
          className="btn-ghost px-2 py-1.5 text-xs"
        >
          <Pencil className="size-3.5" />
          Edit
        </button>
        {canDelete && (
          <form
            action={deleteAction}
            onSubmit={(event) => {
              if (!window.confirm(`Delete “${category.name}”?`)) {
                event.preventDefault();
              }
            }}
          >
            <input type="hidden" name="id" value={category.id} />
            <button
              type="submit"
              disabled={deleting}
              className="btn-ghost px-2 py-1.5 text-xs text-rose-600 hover:bg-rose-50"
            >
              {deleting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Trash2 className="size-3.5" />
              )}
              Delete
            </button>
          </form>
        )}
      </div>
      {error && (
        <p className="basis-full text-xs font-medium text-rose-700">{error}</p>
      )}
    </li>
  );
}
