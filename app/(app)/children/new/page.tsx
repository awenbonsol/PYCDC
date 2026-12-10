import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Layers3 } from "lucide-react";

import { ChildWizard } from "@/components/children/child-wizard";
import { listProgramTracks } from "@/lib/data/programs";

export const metadata: Metadata = { title: "Onboard a child" };
export const dynamic = "force-dynamic";

export default async function NewChildPage() {
  const programs = await listProgramTracks({ activeOnly: true });

  if (programs.length === 0) {
    return (
      <div className="mx-auto max-w-xl">
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
            <Layers3 className="size-6" />
          </span>
          <h1 className="mt-4 font-display text-xl font-bold text-ink">
            Add a program track first
          </h1>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
            Every child is enrolled in a program track, and the onboarding form
            reads from that list. Create at least one active track, then come
            back here.
          </p>
          <Link href="/programs" className="btn-primary mt-5">
            Manage program tracks
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    );
  }

  return <ChildWizard programs={programs} />;
}
