"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { Check, Loader2, X } from "lucide-react";

import {
  updateChildAction,
  type ChildEditState,
} from "@/lib/actions/children";
import {
  BLOOD_TYPES,
  INCOME_BRACKETS,
  RELATIONSHIPS,
  type ChildDetail,
  type ProgramTrack,
} from "@/lib/types";

const initialState: ChildEditState = {};

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "graduated", label: "Graduated" },
  { value: "withdrawn", label: "Withdrawn" },
] as const;

function initialValues(child: ChildDetail): Record<string, string> {
  return {
    first_name: child.firstName,
    last_name: child.lastName,
    birthdate: child.birthdate,
    sex: child.sex,
    guardian_name: child.family?.guardianName ?? "",
    relationship: child.family?.relationship ?? "",
    contact: child.family?.contact ?? "",
    barangay: child.family?.barangay ?? "",
    household_size: child.family?.householdSize?.toString() ?? "",
    income_bracket: child.family?.incomeBracket ?? "",
    program: child.program,
    status: child.status,
    enrolled_at: child.enrolledAt,
    school: child.school ?? "",
    grade_level: child.gradeLevel ?? "",
    blood_type: child.health?.bloodType ?? "",
    allergies: child.health?.allergies ?? "",
    health_notes: child.health?.notes ?? "",
  };
}

function localToday() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function ChildEditForm({
  child,
  programs,
  canEditExistingHealth,
}: {
  child: ChildDetail;
  programs: ProgramTrack[];
  canEditExistingHealth: boolean;
}) {
  const [state, dispatch, pending] = useActionState(
    updateChildAction,
    initialState,
  );
  const [values, setValues] = useState<Record<string, string>>(() =>
    initialValues(child),
  );
  const errors = state.fieldErrors ?? {};
  const healthLocked = Boolean(child.health && !canEditExistingHealth);

  function update(name: string, value: string) {
    setValues((previous) => ({ ...previous, [name]: value }));
  }

  const relationships = RELATIONSHIPS.includes(
    values.relationship as (typeof RELATIONSHIPS)[number],
  )
    ? RELATIONSHIPS
    : [...RELATIONSHIPS, values.relationship].filter(Boolean);
  const incomeBrackets = INCOME_BRACKETS.includes(
    values.income_bracket as (typeof INCOME_BRACKETS)[number],
  )
    ? INCOME_BRACKETS
    : [...INCOME_BRACKETS, values.income_bracket].filter(Boolean);
  const bloodTypes = BLOOD_TYPES.includes(
    values.blood_type as (typeof BLOOD_TYPES)[number],
  )
    ? BLOOD_TYPES
    : [...BLOOD_TYPES, values.blood_type].filter(Boolean);

  return (
    <form
      className="mt-5 space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(() => dispatch(new FormData(event.currentTarget)));
      }}
    >
      <input type="hidden" name="id" value={child.id} />

      {state.error && (
        <p
          role="alert"
          className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 ring-1 ring-rose-100"
        >
          {state.error}
        </p>
      )}

      <Section title="Personal information">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" htmlFor="first_name" error={errors.first_name} required>
            <input
              id="first_name"
              name="first_name"
              className="input"
              value={values.first_name}
              onChange={(event) => update("first_name", event.target.value)}
              autoComplete="off"
            />
          </Field>
          <Field label="Last name" htmlFor="last_name" error={errors.last_name} required>
            <input
              id="last_name"
              name="last_name"
              className="input"
              value={values.last_name}
              onChange={(event) => update("last_name", event.target.value)}
              autoComplete="off"
            />
          </Field>
          <Field label="Birthdate" htmlFor="birthdate" error={errors.birthdate} required>
            <input
              id="birthdate"
              name="birthdate"
              type="date"
              className="input"
              max={localToday()}
              value={values.birthdate}
              onChange={(event) => update("birthdate", event.target.value)}
            />
          </Field>
          <Field label="Sex" htmlFor="sex" error={errors.sex} required>
            <select
              id="sex"
              name="sex"
              className="input cursor-pointer"
              value={values.sex}
              onChange={(event) => update("sex", event.target.value)}
            >
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </Field>
        </div>
      </Section>

      <Section title="Family & household">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Guardian name"
            htmlFor="guardian_name"
            error={errors.guardian_name}
            required
            className="sm:col-span-2"
          >
            <input
              id="guardian_name"
              name="guardian_name"
              className="input"
              value={values.guardian_name}
              onChange={(event) => update("guardian_name", event.target.value)}
            />
          </Field>
          <Field label="Relationship" htmlFor="relationship" error={errors.relationship}>
            <select
              id="relationship"
              name="relationship"
              className="input cursor-pointer"
              value={values.relationship}
              onChange={(event) => update("relationship", event.target.value)}
            >
              <option value="">Select relationship</option>
              {relationships.map((relationship) => (
                <option key={relationship} value={relationship}>
                  {relationship}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Contact number" htmlFor="contact" error={errors.contact}>
            <input
              id="contact"
              name="contact"
              className="input"
              inputMode="tel"
              value={values.contact}
              onChange={(event) => update("contact", event.target.value)}
            />
          </Field>
          <Field label="Barangay" htmlFor="barangay" error={errors.barangay}>
            <input
              id="barangay"
              name="barangay"
              className="input"
              value={values.barangay}
              onChange={(event) => update("barangay", event.target.value)}
            />
          </Field>
          <Field
            label="Household size"
            htmlFor="household_size"
            error={errors.household_size}
          >
            <input
              id="household_size"
              name="household_size"
              type="number"
              min={1}
              max={30}
              className="input"
              value={values.household_size}
              onChange={(event) => update("household_size", event.target.value)}
            />
          </Field>
          <Field
            label="Monthly household income"
            htmlFor="income_bracket"
            error={errors.income_bracket}
            className="sm:col-span-2"
          >
            <select
              id="income_bracket"
              name="income_bracket"
              className="input cursor-pointer"
              value={values.income_bracket}
              onChange={(event) => update("income_bracket", event.target.value)}
            >
              <option value="">Select a bracket</option>
              {incomeBrackets.map((bracket) => (
                <option key={bracket} value={bracket}>
                  {bracket}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </Section>

      <Section title="Program & enrollment">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Program track" htmlFor="program" error={errors.program} required>
            <select
              id="program"
              name="program"
              className="input cursor-pointer"
              value={values.program}
              onChange={(event) => update("program", event.target.value)}
            >
              <option value="">Select a program track…</option>
              {programs.map((track) => (
                <option key={track.code} value={track.code}>
                  {track.name}
                  {track.isActive ? "" : " (inactive)"}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Status" htmlFor="status" error={errors.status} required>
            <select
              id="status"
              name="status"
              className="input cursor-pointer"
              value={values.status}
              onChange={(event) => update("status", event.target.value)}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Enrollment date"
            htmlFor="enrolled_at"
            error={errors.enrolled_at}
            required
          >
            <input
              id="enrolled_at"
              name="enrolled_at"
              type="date"
              className="input"
              max={localToday()}
              value={values.enrolled_at}
              onChange={(event) => update("enrolled_at", event.target.value)}
            />
          </Field>
          <Field label="School" htmlFor="school" error={errors.school}>
            <input
              id="school"
              name="school"
              className="input"
              value={values.school}
              onChange={(event) => update("school", event.target.value)}
            />
          </Field>
          <Field label="Grade level" htmlFor="grade_level" error={errors.grade_level}>
            <input
              id="grade_level"
              name="grade_level"
              className="input"
              value={values.grade_level}
              onChange={(event) => update("grade_level", event.target.value)}
            />
          </Field>
        </div>
      </Section>

      <Section title="Health record">
        {healthLocked && (
          <p className="mb-4 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-relaxed font-medium text-amber-800 ring-1 ring-amber-100">
            An existing health record can only be edited by an admin. You can
            still update the child&apos;s other details.
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Blood type" htmlFor="blood_type" error={errors.blood_type}>
            <select
              id="blood_type"
              name="blood_type"
              className="input cursor-pointer disabled:cursor-not-allowed disabled:bg-slate-50"
              disabled={healthLocked}
              value={values.blood_type}
              onChange={(event) => update("blood_type", event.target.value)}
            >
              <option value="">Unknown / not recorded</option>
              {bloodTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            {healthLocked && (
              <input type="hidden" name="blood_type" value={values.blood_type} />
            )}
          </Field>
          <Field label="Allergies" htmlFor="allergies" error={errors.allergies}>
            <input
              id="allergies"
              name="allergies"
              className="input read-only:bg-slate-50"
              readOnly={healthLocked}
              value={values.allergies}
              onChange={(event) => update("allergies", event.target.value)}
            />
          </Field>
          <Field
            label="Health notes"
            htmlFor="health_notes"
            error={errors.health_notes}
            className="sm:col-span-2"
          >
            <textarea
              id="health_notes"
              name="health_notes"
              className="input min-h-24 resize-y read-only:bg-slate-50"
              readOnly={healthLocked}
              value={values.health_notes}
              onChange={(event) => update("health_notes", event.target.value)}
            />
          </Field>
        </div>
        {!healthLocked && (
          <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
            Clear all health fields and save to remove the health record.
          </p>
        )}
      </Section>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-5">
        <Link href={`/children/${child.id}`} className="btn-secondary">
          <X className="size-4" />
          Cancel
        </Link>
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Check className="size-4" />
          )}
          {pending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="font-display text-sm font-bold text-ink">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Field({
  label,
  htmlFor,
  error,
  required,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label className="label" htmlFor={htmlFor}>
        {label}
        {required && <span className="text-blush-600"> *</span>}
      </label>
      {children}
      {error && (
        <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>
      )}
    </div>
  );
}
