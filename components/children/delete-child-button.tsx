"use client";

import { useActionState } from "react";
import { Loader2, Trash2 } from "lucide-react";

import {
  deleteChildAction,
  type ChildDeleteState,
} from "@/lib/actions/children";

const initialState: ChildDeleteState = {};

export function DeleteChildButton({
  childId,
  childName,
}: {
  childId: string;
  childName: string;
}) {
  const [state, formAction, pending] = useActionState(
    deleteChildAction,
    initialState,
  );

  return (
    <div className="flex flex-col items-end gap-1">
      <form
        action={formAction}
        onSubmit={(event) => {
          if (
            !window.confirm(
              `Delete ${childName}? This permanently removes the child profile, family record, health data, and attendance history. This cannot be undone.`,
            )
          ) {
            event.preventDefault();
          }
        }}
      >
        <input type="hidden" name="id" value={childId} />
        <button
          type="submit"
          disabled={pending}
          className="btn-ghost px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
        >
          {pending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Trash2 className="size-3.5" />
          )}
          {pending ? "Deleting…" : "Delete child"}
        </button>
      </form>
      {state.error && (
        <p
          role="alert"
          className="max-w-xs rounded-xl bg-rose-50 px-3 py-2 text-right text-xs font-medium text-rose-700 ring-1 ring-rose-100"
        >
          {state.error}
        </p>
      )}
    </div>
  );
}
