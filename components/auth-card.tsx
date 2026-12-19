import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Brand } from "@/components/brand";

export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-5 py-4">
          <Brand />
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:text-brand-800"
          >
            <ArrowLeft className="size-3.5" />
            Back to sign in
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-start justify-center px-4 py-10 sm:items-center">
        <div className="w-full max-w-md">
          <h1 className="font-display text-2xl font-extrabold text-ink">
            {title}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
            {subtitle}
          </p>

          <div className="card mt-6 p-6">{children}</div>

          <p className="mt-6 text-center text-xs leading-relaxed text-slate-400">
            Access is limited to PYCDC staff and authorized program volunteers.
            <br />
            Child records are confidential.
          </p>
        </div>
      </main>
    </div>
  );
}
