import { z } from "zod";

import { INCOME_BRACKETS, RELATIONSHIPS } from "@/lib/types";

const requiredName = (label: string) =>
  z
    .string()
    .trim()
    .min(2, `${label} must be at least 2 characters`)
    .max(80, `${label} is too long`);

const birthdate = z
  .string()
  .min(1, "Birthdate is required")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return false;
    const earliest = new Date(1980, 0, 1);
    return date <= new Date() && date >= earliest;
  }, "Enter a valid birthdate");

const contact = z
  .string()
  .trim()
  .max(40, "Contact number is too long")
  .refine(
    (value) => value === "" || /^[0-9+()\s-]{7,}$/.test(value),
    "Enter a valid contact number",
  );

const householdSize = z.preprocess(
  (value) => (value === "" || value == null ? undefined : value),
  z.coerce
    .number({ message: "Enter the number of people in the household" })
    .int("Use a whole number")
    .min(1, "At least 1 person")
    .max(30, "That seems too high")
    .optional(),
);

const incomeBracket = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || (INCOME_BRACKETS as readonly string[]).includes(value),
    "Select a valid income bracket",
  );

const relationship = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || (RELATIONSHIPS as readonly string[]).includes(value),
    "Select a valid relationship",
  );

const optionalText = (max: number, label: string) =>
  z.string().trim().max(max, `${label} is too long`);

export const personalStepSchema = z.object({
  first_name: requiredName("First name"),
  last_name: requiredName("Last name"),
  birthdate,
  sex: z.enum(["male", "female"], { message: "Select a sex" }),
});

export const familyStepSchema = z.object({
  guardian_name: requiredName("Guardian name"),
  relationship,
  contact,
  barangay: optionalText(120, "Barangay"),
  household_size: householdSize,
  income_bracket: incomeBracket,
});

export const programStepSchema = z.object({
  program: z.string().trim().min(1, "Choose a program track"),
  status: z.enum(["active", "graduated", "withdrawn"], {
    message: "Select a status",
  }),
  enrolled_at: z
    .string()
    .min(1, "Enrollment date is required")
    .refine((value) => {
      const date = new Date(`${value}T00:00:00`);
      return !Number.isNaN(date.getTime()) && date <= new Date();
    }, "Enrollment date cannot be in the future"),
  school: optionalText(160, "School"),
  grade_level: optionalText(60, "Grade level"),
});

export const healthStepSchema = z.object({
  blood_type: optionalText(10, "Blood type"),
  allergies: optionalText(300, "Allergies"),
  health_notes: optionalText(1000, "Health notes"),
});

export const createChildSchema = personalStepSchema
  .merge(familyStepSchema)
  .merge(programStepSchema)
  .merge(healthStepSchema);

export type ChildFormValues = z.infer<typeof createChildSchema>;

export const stepSchemas = [
  personalStepSchema,
  familyStepSchema,
  programStepSchema,
  healthStepSchema,
] as const;

/** Mask a household size that arrived as "" into undefined before parsing. */
export function normalizeForParse(values: Record<string, string>) {
  return {
    ...values,
    household_size:
      values.household_size === "" ? undefined : values.household_size,
  };
}

export function toFieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !errors[key]) {
      errors[key] = issue.message;
    }
  }
  return errors;
}

export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
export const ACCEPTED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function validatePhoto(file: File): string | null {
  if (file.size === 0) return null;
  if (!ACCEPTED_PHOTO_TYPES.includes(file.type)) {
    return "Use a JPG, PNG, or WebP image";
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return "Photo must be 2 MB or smaller";
  }
  return null;
}
