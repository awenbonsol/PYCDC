import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";

import { ChildEditForm } from "@/components/children/child-edit-form";
import { getStaffUser } from "@/lib/auth";
import { getChild } from "@/lib/data/children";
import { listProgramTracks } from "@/lib/data/programs";

export const metadata: Metadata = { title: "Edit child profile" };
export const dynamic = "force-dynamic";

export default async function EditChildPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [child, tracks, user] = await Promise.all([
    getChild(id),
    listProgramTracks(),
    getStaffUser(),
  ]);

  if (!child) notFound();

  const programs = tracks.filter(
    (track) => track.isActive || track.code === child.program,
  );
  if (!programs.some((track) => track.code === child.program)) {
    programs.unshift({
      code: child.program,
      name: `${child.program} (current)`,
      description: null,
      isActive: false,
    });
  }

  const canEditExistingHealth =
    Boolean(user?.hasStaffProfile) && user?.role === "admin";

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        href={`/children/${child.id}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-brand-700"
      >
        <ArrowLeft className="size-3.5" />
        Back to child profile
      </Link>

      <div className="mt-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-600">
          Child profile
        </p>
        <h1 className="mt-1 flex items-center gap-2 font-display text-2xl font-extrabold sm:text-3xl">
          <Pencil className="size-6 text-brand-500" />
          Edit {child.firstName} {child.lastName}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500">
          Update personal, family, enrollment, and health details. Changes are
          visible to authorized PYCDC staff only.
        </p>
      </div>

      <ChildEditForm
        child={child}
        programs={programs}
        canEditExistingHealth={canEditExistingHealth}
      />
    </div>
  );
}
