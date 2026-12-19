"use server";

import { revalidatePath } from "next/cache";

import { getStaffUser } from "@/lib/auth";
import {
  createProgramTrack,
  deleteProgramTrack,
  updateProgramTrack,
} from "@/lib/data/programs";
import { programTrackSchema } from "@/lib/validation/program";

export type ProgramActionState = {
  error?: string;
  ok?: boolean;
  createdCode?: string;
};

async function requireAdmin(): Promise<string | null> {
  const user = await getStaffUser();
  if (!user) return "Your session has expired. Please sign in again.";
  if (!user.hasStaffProfile) {
    return "Your account isn’t linked to a staff profile yet.";
  }
  if (user.role !== "admin") {
    return "Only admins can manage program tracks.";
  }
  return null;
}

function revalidatePrograms() {
  revalidatePath("/programs");
  revalidatePath("/children");
  revalidatePath("/children/new");
}

export async function createProgramTrackAction(
  _state: ProgramActionState,
  formData: FormData,
): Promise<ProgramActionState> {
  const denied = await requireAdmin();
  if (denied) return { error: denied };

  const parsed = programTrackSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the fields." };
  }

  let createdCode = "";
  try {
    const track = await createProgramTrack(parsed.data);
    createdCode = track.code;
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Something went wrong while saving the track.",
    };
  }

  revalidatePrograms();
  return { ok: true, createdCode };
}

export async function updateProgramTrackAction(
  _state: ProgramActionState,
  formData: FormData,
): Promise<ProgramActionState> {
  const denied = await requireAdmin();
  if (denied) return { error: denied };

  const code = String(formData.get("code") ?? "").trim();
  if (!code) return { error: "Missing program track." };

  const parsed = programTrackSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the fields." };
  }

  try {
    await updateProgramTrack(code, {
      ...parsed.data,
      isActive: formData.get("is_active") === "on",
    });
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Something went wrong while updating the track.",
    };
  }

  revalidatePrograms();
  return { ok: true };
}

export async function deleteProgramTrackAction(
  _state: ProgramActionState,
  formData: FormData,
): Promise<ProgramActionState> {
  const denied = await requireAdmin();
  if (denied) return { error: denied };

  const code = String(formData.get("code") ?? "").trim();
  if (!code) return { error: "Missing program track." };

  try {
    await deleteProgramTrack(code);
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Something went wrong while deleting the track.",
    };
  }

  revalidatePrograms();
  return { ok: true };
}
