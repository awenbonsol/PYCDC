"use client";

import { useEffect } from "react";
import { AlertTriangle, Database } from "lucide-react";

export default function PortalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const schemaMissing =
    /schema cache|could not find the table/i.test(error.message);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center justify-center rounded-2xl border border-rose-200 bg-white px-6 py-14 text-center shadow-sm">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
        {schemaMissing ? (
          <Database className="size-5" />
        ) : (
          <AlertTriangle className="size-5" />
        )}
      </span>
      <h2 className="mt-4 font-display text-lg font-bold text-ink">
        {schemaMissing
          ? "The database schema is missing"
          : "We couldn’t load this page"}
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
        {schemaMissing ? (
          <>
            Run <code className="font-semibold">supabase/schema.sql</code> in
            your Supabase SQL editor (or restart the project to refresh the
            schema cache), then try again.
          </>
        ) : (
          <>
            Something went wrong while talking to the database. Try again, or
            head back to the children list.
          </>
        )}
      </p>
      {schemaMissing && (
        <details className="mt-3 w-full text-left">
          <summary className="cursor-pointer text-xs font-semibold text-slate-500">
            Technical details
          </summary>
          <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600">
            {error.message}
          </pre>
        </details>
      )}
      <div className="mt-5 flex gap-2">
        <button type="button" onClick={reset} className="btn-primary">
          Try again
        </button>
        <a href="/children" className="btn-secondary">
          Back to children
        </a>
      </div>
    </div>
  );
}
