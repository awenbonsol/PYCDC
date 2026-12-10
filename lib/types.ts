export const CHILD_STATUSES = [
  { value: "active", label: "Active" },
  { value: "graduated", label: "Graduated" },
  { value: "withdrawn", label: "Withdrawn" },
] as const;

export type ChildStatus = (typeof CHILD_STATUSES)[number]["value"];

export const SEXES = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
] as const;

export type Sex = (typeof SEXES)[number]["value"];

export type ProgramTrack = {
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  childCount?: number;
};

export const INCOME_BRACKETS = [
  "Below ₱10,000",
  "₱10,000 – ₱19,999",
  "₱20,000 – ₱29,999",
  "₱30,000 and above",
  "Prefer not to say",
] as const;

export const RELATIONSHIPS = [
  "Mother",
  "Father",
  "Grandmother",
  "Grandfather",
  "Aunt",
  "Uncle",
  "Sibling",
  "Guardian",
  "Other",
] as const;

export const BLOOD_TYPES = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
  "Unknown",
] as const;

export type Role = "admin" | "staff";

export type StaffUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  /** True only when an active row exists in public.staff_profiles. */
  hasStaffProfile: boolean;
};

export type ChildListItem = {
  id: string;
  code: string;
  firstName: string;
  lastName: string;
  birthdate: string;
  sex: Sex;
  program: string;
  status: ChildStatus;
  enrolledAt: string;
  photoUrl: string | null;
  guardianName: string | null;
};

export type ChildFamily = {
  guardianName: string;
  relationship: string;
  contact: string | null;
  barangay: string | null;
  householdSize: number | null;
  incomeBracket: string | null;
};

export type ChildHealth = {
  bloodType: string | null;
  allergies: string | null;
  notes: string | null;
};

export type ChildDetail = ChildListItem & {
  school: string | null;
  gradeLevel: string | null;
  family: ChildFamily | null;
  health: ChildHealth | null;
  createdAt: string;
};
