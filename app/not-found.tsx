import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-surface px-6">
      <div className="card max-w-md px-8 py-12 text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-600">
          PYCDC Staff Portal
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold">
          Page not found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          The profile or page you are looking for may have been moved or
          archived.
        </p>
        <Link href="/children" className="btn-primary mt-6">
          Back to children
        </Link>
      </div>
    </div>
  );
}
