"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getStaffUser } from "@/lib/auth";
import { createChild } from "@/lib/data/children";
import { listProgramTracks } from "@/lib/data/programs";
import {
  createChildSchema,
  normalizeForParse,
  toFieldErrors,
  validatePhoto,
} from "@/lib/validation/child";

export type CreateChildState = {
  error?: string;
  fieldErrors?: Record<string, string>;
};

const FIELDS = [
  "first_name",
  "last_name",
  "birthdate",
  "sex",
  "guardian_name",
  "relationship",
  "contact",
  "barangay",
  "household_size",
  "income_bracket",
  "program",
  "status",
  "enrolled_at",
  "school",
  "grade_level",
  "blood_type",
  "allergies",
  "health_notes",
] as const;

export async function createChildAction(
  formData: FormData,
): Promise<CreateChildState> {
  const user = await getStaffUser();
  if (!user) {
    return { error: "Your session has expired. Please sign in again." };
  }
  if (!user.hasStaffProfile) {
    return {
      error:
        "Your account isn't linked to an active staff profile. An admin needs to add you to staff_profiles before you can save a child.",
    };
  }

  const raw: Record<string, string> = {};
  for (const field of FIELDS) {
    raw[field] = String(formData.get(field) ?? "");
  }

  const parsed = createChildSchema.safeParse(normalizeForParse(raw));
  if (!parsed.success) {
    return {
      error: "Please check the highlighted fields.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  let programs;
  try {
    programs = await listProgramTracks({ activeOnly: true });
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Could not check the program track list.",
    };
  }

  if (!programs.some((track) => track.code === parsed.data.program)) {
    return {
      error: "Please check the highlighted fields.",
      fieldErrors: { program: "Choose an active program track." },
    };
  }

  const photoEntry = formData.get("photo");
  let photo: File | null = null;
  if (photoEntry instanceof File && photoEntry.size > 0) {
    const photoError = validatePhoto(photoEntry);
    if (photoError) {
      return { fieldErrors: { photo: photoError } };
    }
    photo = photoEntry;
  }

  let childId: string;
  try {
    childId = await createChild(parsed.data, photo, user.id);
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Something went wrong while saving the profile.",
    };
  }

  revalidatePath("/children");
  redirect(`/children/${childId}?created=1`);
}
