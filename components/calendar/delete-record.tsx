"use client";

import { useActionState } from "react";
import { Loader2, Trash2 } from "lucide-react";

import type { CalendarActionState } from "@/lib/actions/calendar";

const initialState: CalendarActionState = {};

export function DeleteRecord({
  action,
  id,
  label,
  confirm,
}: {
  action: (
    state: CalendarActionState,
    formData: FormData,
  ) => Promise<CalendarActionState>;
  id: string;
  label: string;
  confirm: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!window.confirm(confirm)) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        className="btn-ghost text-rose-600 hover:bg-rose-50 hover:text-rose-700"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Trash2 className="size-4" />
        )}
        {label}
      </button>
      {state.error && (
        <p className="mt-2 text-xs font-medium text-rose-700">{state.error}</p>
      )}
    </form>
  );
}
