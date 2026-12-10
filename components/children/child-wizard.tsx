"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  HeartPulse,
  ImagePlus,
  Loader2,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";

import { createChildAction } from "@/lib/actions/children";
import {
  BLOOD_TYPES,
  INCOME_BRACKETS,
  RELATIONSHIPS,
  type ProgramTrack,
} from "@/lib/types";
import {
  createChildSchema,
  normalizeForParse,
  stepSchemas,
  toFieldErrors,
  validatePhoto,
} from "@/lib/validation/child";
import {
  cn,
  formatDate,
  getAge,
  statusLabel,
} from "@/lib/utils";

const STEPS: Array<{
  title: string;
  blurb: string;
  icon: LucideIcon;
}> = [
  {
    title: "Personal",
    blurb: "Name, birthdate, and a photo to recognize the child.",
    icon: UserRound,
  },
  {
    title: "Family",
    blurb: "Guardian and household details for follow-up visits.",
    icon: Users,
  },
  {
    title: "Program",
    blurb: "Track, enrollment date, and school information.",
    icon: GraduationCap,
  },
  {
    title: "Health",
    blurb: "Optional medical notes and a final review.",
    icon: HeartPulse,
  },
];

const EMPTY_VALUES: Record<string, string> = {
  first_name: "",
  last_name: "",
  birthdate: "",
  sex: "",
  guardian_name: "",
  relationship: "",
  contact: "",
  barangay: "",
  household_size: "",
  income_bracket: "",
  program: "",
  status: "active",
  enrolled_at: "",
  school: "",
  grade_level: "",
  blood_type: "",
  allergies: "",
  health_notes: "",
};

const FIELD_STEP: Record<string, number> = {
  first_name: 0,
  last_name: 0,
  birthdate: 0,
  sex: 0,
  photo: 0,
  guardian_name: 1,
  relationship: 1,
  contact: 1,
  barangay: 1,
  household_size: 1,
  income_bracket: 1,
  program: 2,
  status: 2,
  enrolled_at: 2,
  school: 2,
  grade_level: 2,
  blood_type: 3,
  allergies: 3,
  health_notes: 3,
};

function localToday() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function stepForErrors(fields: Record<string, string>) {
  const steps = Object.keys(fields).map((field) => FIELD_STEP[field] ?? 0);
  return steps.length ? Math.min(...steps) : 0;
}

export function ChildWizard({ programs }: { programs: ProgramTrack[] }) {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Record<string, string>>(() => ({
    ...EMPTY_VALUES,
    enrolled_at: localToday(),
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const formTopRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  function update(name: string, value: string) {
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => {
      if (!previous[name]) return previous;
      const next = { ...previous };
      delete next[name];
      return next;
    });
  }

  function goToStep(nextStep: number) {
    setStep(nextStep);
    setSubmitError(null);
    formTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function validateStep(index: number) {
    const result = stepSchemas[index].safeParse(normalizeForParse(values));
    if (!result.success) {
      setErrors(toFieldErrors(result.error));
      return false;
    }
    setErrors({});
    return true;
  }

  function next() {
    if (!validateStep(step)) return;
    goToStep(Math.min(step + 1, STEPS.length - 1));
  }

  function back() {
    setErrors({});
    setSubmitError(null);
    setStep((current) => Math.max(0, current - 1));
    formTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const error = validatePhoto(file);
    if (error) {
      setErrors((previous) => ({ ...previous, photo: error }));
      event.target.value = "";
      return;
    }

    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
    setErrors((previous) => {
      const next = { ...previous };
      delete next.photo;
      return next;
    });
  }

  function removePhoto() {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function submit() {
    setSubmitError(null);

    const parsed = createChildSchema.safeParse(normalizeForParse(values));
    if (!parsed.success) {
      const fieldErrors = toFieldErrors(parsed.error);
      setErrors(fieldErrors);
      setStep(stepForErrors(fieldErrors));
      formTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    const formData = new FormData();
    for (const [key, value] of Object.entries(values)) {
      formData.set(key, value);
    }
    if (photo) formData.set("photo", photo);

    startTransition(async () => {
      const result = await createChildAction(formData);
      if (!result) return;
      if (result.fieldErrors) {
        setErrors(result.fieldErrors);
        setStep(stepForErrors(result.fieldErrors));
      }
      if (result.error) {
        setSubmitError(result.error);
        document.getElementById("wizard-error")?.focus();
      }
    });
  }

  const age = values.birthdate ? getAge(values.birthdate) : null;
  const selectedProgram = programs.find(
    (track) => track.code === values.program,
  );

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        href="/children"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-brand-700"
      >
        <ArrowLeft className="size-3.5" />
        Back to children
      </Link>

      <div className="mt-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-600">
          Onboarding
        </p>
        <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
          Onboard a child
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500">
          Four short steps to create a complete profile. A unique PYCDC child
          code is generated automatically when you save.
        </p>
      </div>

      <div ref={formTopRef} className="scroll-mt-24" />

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:sticky lg:top-24 lg:block">
          <div className="card p-4">
            <ol className="space-y-1">
              {STEPS.map((item, index) => {
                const Icon = item.icon;
                const isDone = index < step;
                const isCurrent = index === step;
                return (
                  <li key={item.title}>
                    <button
                      type="button"
                      onClick={() => isDone && goToStep(index)}
                      disabled={!isDone}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-left transition",
                        isCurrent && "bg-brand-50 ring-1 ring-brand-100",
                        isDone && "cursor-pointer hover:bg-slate-50",
                        !isDone && !isCurrent && "cursor-default opacity-60",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                          isDone && "bg-emerald-100 text-emerald-700",
                          isCurrent && "bg-brand-500 text-white",
                          !isDone && !isCurrent && "bg-slate-100 text-slate-400",
                        )}
                      >
                        {isDone ? <Check className="size-3.5" /> : index + 1}
                      </span>
                      <span className="min-w-0">
                        <span
                          className={cn(
                            "flex items-center gap-1.5 text-sm font-semibold",
                            isCurrent ? "text-brand-800" : "text-slate-700",
                          )}
                        >
                          <Icon className="size-3.5 text-slate-400" />
                          {item.title}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">
                          {item.blurb}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="mt-4 rounded-2xl border border-brand-100 bg-brand-50/70 p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-brand-800">
              <ShieldCheck className="size-4" />
              Privacy reminder
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-brand-800/80">
              Child records are confidential. Only enter information needed for
              sponsorship, health follow-up, and family engagement.
            </p>
          </div>
        </aside>

        <div className="card overflow-hidden">
          <div className="border-b border-slate-100 bg-slate-50/60 px-5 py-4 sm:px-6">
            <div className="flex items-center justify-between gap-3 lg:hidden">
              <p className="text-xs font-bold text-slate-600">
                Step {step + 1} of {STEPS.length}
              </p>
              <p className="text-xs font-semibold text-brand-700">
                {STEPS[step].title}
              </p>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 lg:hidden">
              <div
                className="h-full rounded-full bg-brand-500 transition-all duration-300"
                style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
              />
            </div>
            <div className="hidden items-center gap-2 lg:flex">
              <span className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                {(() => {
                  const Icon = STEPS[step].icon;
                  return <Icon className="size-4" />;
                })()}
              </span>
              <div>
                <p className="font-display text-sm font-bold text-ink">
                  {STEPS[step].title}
                </p>
                <p className="text-[11px] text-slate-500">{STEPS[step].blurb}</p>
              </div>
            </div>
          </div>

          <form
            className="p-5 sm:p-6"
            onSubmit={(event) => {
              event.preventDefault();
              if (step < STEPS.length - 1) next();
              else submit();
            }}
          >
            {submitError && (
              <p
                id="wizard-error"
                tabIndex={-1}
                role="alert"
                className="mb-5 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 ring-1 ring-rose-100 outline-none"
              >
                {submitError}
              </p>
            )}

            {step === 0 && (
              <div className="space-y-5">
                <div className="flex items-center gap-4">
                  <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 text-slate-300 ring-1 ring-slate-200">
                    {photoPreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={photoPreview}
                        alt="Selected child photo"
                        className="size-full object-cover"
                      />
                    ) : (
                      <Camera className="size-6" />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="btn-secondary py-2 text-xs"
                      >
                        <ImagePlus className="size-3.5" />
                        {photo ? "Replace photo" : "Upload photo"}
                      </button>
                      {photo && (
                        <button
                          type="button"
                          onClick={removePhoto}
                          className="btn-ghost py-2 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="size-3.5" />
                          Remove
                        </button>
                      )}
                    </div>
                    <p className="hint">Optional · JPG, PNG, or WebP up to 2 MB</p>
                    {errors.photo && (
                      <p className="mt-1 text-xs font-medium text-rose-600">
                        {errors.photo}
                      </p>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handlePhotoChange}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="First name" htmlFor="first_name" error={errors.first_name} required>
                    <input
                      id="first_name"
                      className="input"
                      value={values.first_name}
                      onChange={(event) => update("first_name", event.target.value)}
                      placeholder="e.g., Sofia"
                      autoComplete="off"
                      autoFocus
                    />
                  </Field>
                  <Field label="Last name" htmlFor="last_name" error={errors.last_name} required>
                    <input
                      id="last_name"
                      className="input"
                      value={values.last_name}
                      onChange={(event) => update("last_name", event.target.value)}
                      placeholder="e.g., Reyes"
                      autoComplete="off"
                    />
                  </Field>
                  <Field
                    label="Birthdate"
                    htmlFor="birthdate"
                    error={errors.birthdate}
                    hint={age !== null ? `${age} years old` : undefined}
                    required
                  >
                    <input
                      id="birthdate"
                      type="date"
                      className="input"
                      value={values.birthdate}
                      max={localToday()}
                      onChange={(event) => update("birthdate", event.target.value)}
                    />
                  </Field>
                  <Field label="Sex" htmlFor="sex" error={errors.sex} required>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { value: "female", label: "Female" },
                        { value: "male", label: "Male" },
                      ].map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => update("sex", option.value)}
                          aria-pressed={values.sex === option.value}
                          className={cn(
                            "rounded-xl border px-4 py-2.5 text-sm font-semibold transition",
                            values.sex === option.value
                              ? "border-brand-500 bg-brand-50 text-brand-700 ring-2 ring-brand-500/15"
                              : "border-slate-300 bg-white text-slate-600 hover:border-slate-400",
                          )}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </Field>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Guardian name"
                  htmlFor="guardian_name"
                  error={errors.guardian_name}
                  className="sm:col-span-2"
                  required
                >
                  <input
                    id="guardian_name"
                    className="input"
                    value={values.guardian_name}
                    onChange={(event) => update("guardian_name", event.target.value)}
                    placeholder="Full name of parent or guardian"
                  />
                </Field>
                <Field label="Relationship" htmlFor="relationship" error={errors.relationship}>
                  <select
                    id="relationship"
                    className="input cursor-pointer"
                    value={values.relationship}
                    onChange={(event) => update("relationship", event.target.value)}
                  >
                    <option value="">Select relationship</option>
                    {RELATIONSHIPS.map((relationship) => (
                      <option key={relationship} value={relationship}>
                        {relationship}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field
                  label="Contact number"
                  htmlFor="contact"
                  error={errors.contact}
                  hint="Mobile or landline, if available"
                >
                  <input
                    id="contact"
                    className="input"
                    inputMode="tel"
                    value={values.contact}
                    onChange={(event) => update("contact", event.target.value)}
                    placeholder="0917 555 0100"
                  />
                </Field>
                <Field label="Barangay" htmlFor="barangay" error={errors.barangay}>
                  <input
                    id="barangay"
                    className="input"
                    value={values.barangay}
                    onChange={(event) => update("barangay", event.target.value)}
                    placeholder="Pulong Yantok"
                  />
                </Field>
                <Field
                  label="Household size"
                  htmlFor="household_size"
                  error={errors.household_size}
                  hint="Number of people living in the home"
                >
                  <input
                    id="household_size"
                    type="number"
                    min={1}
                    max={30}
                    className="input"
                    value={values.household_size}
                    onChange={(event) => update("household_size", event.target.value)}
                    placeholder="e.g., 5"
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
                    className="input cursor-pointer"
                    value={values.income_bracket}
                    onChange={(event) => update("income_bracket", event.target.value)}
                  >
                    <option value="">Select a bracket</option>
                    {INCOME_BRACKETS.map((bracket) => (
                      <option key={bracket} value={bracket}>
                        {bracket}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <Field
                  label="Program track"
                  htmlFor="program"
                  error={errors.program}
                  required
                >
                  <select
                    id="program"
                    className="input cursor-pointer"
                    value={values.program}
                    onChange={(event) => update("program", event.target.value)}
                  >
                    <option value="">Select a program track…</option>
                    {programs.map((track) => (
                      <option key={track.code} value={track.code}>
                        {track.name}
                      </option>
                    ))}
                  </select>
                  {selectedProgram?.description && (
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                      {selectedProgram.description}
                    </p>
                  )}
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Status" htmlFor="status" error={errors.status} required>
                    <select
                      id="status"
                      className="input cursor-pointer"
                      value={values.status}
                      onChange={(event) => update("status", event.target.value)}
                    >
                      <option value="active">Active</option>
                      <option value="graduated">Graduated</option>
                      <option value="withdrawn">Withdrawn</option>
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
                      type="date"
                      className="input"
                      value={values.enrolled_at}
                      max={localToday()}
                      onChange={(event) => update("enrolled_at", event.target.value)}
                    />
                  </Field>
                  <Field label="School" htmlFor="school" error={errors.school}>
                    <input
                      id="school"
                      className="input"
                      value={values.school}
                      onChange={(event) => update("school", event.target.value)}
                      placeholder="e.g., Pulong Yantok Elementary School"
                    />
                  </Field>
                  <Field label="Grade level" htmlFor="grade_level" error={errors.grade_level}>
                    <input
                      id="grade_level"
                      className="input"
                      value={values.grade_level}
                      onChange={(event) => update("grade_level", event.target.value)}
                      placeholder="e.g., Grade 4"
                    />
                  </Field>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Blood type" htmlFor="blood_type" error={errors.blood_type}>
                    <select
                      id="blood_type"
                      className="input cursor-pointer"
                      value={values.blood_type}
                      onChange={(event) => update("blood_type", event.target.value)}
                    >
                      <option value="">Unknown / not recorded</option>
                      {BLOOD_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Allergies" htmlFor="allergies" error={errors.allergies}>
                    <input
                      id="allergies"
                      className="input"
                      value={values.allergies}
                      onChange={(event) => update("allergies", event.target.value)}
                      placeholder="e.g., Peanut allergy"
                    />
                  </Field>
                  <Field
                    label="Health notes"
                    htmlFor="health_notes"
                    error={errors.health_notes}
                    hint="Visible to staff. Keep only what is needed for care and follow-up."
                    className="sm:col-span-2"
                  >
                    <textarea
                      id="health_notes"
                      className="input min-h-24 resize-y"
                      value={values.health_notes}
                      onChange={(event) => update("health_notes", event.target.value)}
                      placeholder="Conditions, maintenance medication, or other care notes…"
                    />
                  </Field>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-sm font-bold text-ink">
                      Review profile
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Code generated on save
                    </p>
                  </div>
                  <dl className="mt-3 grid gap-x-6 gap-y-2 text-xs sm:grid-cols-2">
                    <Summary label="Full name">
                      {values.first_name || values.last_name
                        ? `${values.first_name} ${values.last_name}`.trim()
                        : "—"}
                    </Summary>
                    <Summary label="Birthdate / Age">
                      {values.birthdate
                        ? `${formatDate(values.birthdate)}${age !== null ? ` · ${age} yrs` : ""}`
                        : "—"}
                    </Summary>
                    <Summary label="Sex">
                      {values.sex === "male"
                        ? "Male"
                        : values.sex === "female"
                          ? "Female"
                          : "—"}
                    </Summary>
                    <Summary label="Guardian">
                      {values.guardian_name
                        ? `${values.guardian_name}${values.relationship ? ` (${values.relationship})` : ""}`
                        : "—"}
                    </Summary>
                    <Summary label="Contact">{values.contact || "—"}</Summary>
                    <Summary label="Barangay">{values.barangay || "—"}</Summary>
                    <Summary label="Program">
                      {programs.find((track) => track.code === values.program)
                        ?.name ?? "—"}
                    </Summary>
                    <Summary label="Status / Enrolled">
                      {statusLabel(values.status)} · {formatDate(values.enrolled_at)}
                    </Summary>
                    <Summary label="School">{values.school || "—"}</Summary>
                    <Summary label="Grade level">{values.grade_level || "—"}</Summary>
                    <Summary label="Blood type">{values.blood_type || "—"}</Summary>
                    <Summary label="Allergies">{values.allergies || "—"}</Summary>
                  </dl>
                  {values.health_notes && (
                    <p className="mt-3 border-t border-slate-200 pt-3 text-xs text-slate-600">
                      <span className="font-semibold text-slate-700">
                        Health notes:
                      </span>{" "}
                      {values.health_notes}
                    </p>
                  )}
                </div>

                <p className="flex items-start gap-2 rounded-xl bg-emerald-50/70 px-3 py-2.5 text-[11px] leading-relaxed text-emerald-800 ring-1 ring-emerald-100">
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" />
                  The profile is saved to PYCDC records only. You can update
                  details from the child&apos;s profile after onboarding.
                </p>
              </div>
            )}

            <div className="mt-7 flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={back}
                disabled={step === 0 || pending}
                className="btn-ghost"
              >
                <ChevronLeft className="size-4" />
                Back
              </button>

              <div className="flex items-center gap-2">
                <span className="hidden text-xs text-slate-400 sm:block">
                  Step {step + 1} of {STEPS.length}
                </span>
                <button type="submit" disabled={pending} className="btn-primary">
                  {step < STEPS.length - 1 ? (
                    <>
                      Continue
                      <ChevronRight className="size-4" />
                    </>
                  ) : pending ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Creating profile…
                    </>
                  ) : (
                    <>
                      <Check className="size-4" />
                      Create profile
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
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
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>
      ) : hint ? (
        <p className="hint">{hint}</p>
      ) : null}
    </div>
  );
}

function Summary({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-slate-200/70 pb-1.5">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-700">{children}</dd>
    </div>
  );
}
