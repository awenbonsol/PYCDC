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

export type StaffMember = {
  id: string;
  fullName: string;
  email: string | null;
  role: Role;
  isActive: boolean;
  createdAt: string;
};

export type RegistrationInviteStatus =
  | "active"
  | "expired"
  | "used"
  | "revoked";

export type RegistrationInvite = {
  id: string;
  token: string;
  role: Role;
  note: string | null;
  status: RegistrationInviteStatus;
  expiresAt: string;
  usedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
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

export const WEEKDAYS = [
  { value: "mon", label: "Mon" },
  { value: "tue", label: "Tue" },
  { value: "wed", label: "Wed" },
  { value: "thu", label: "Thu" },
  { value: "fri", label: "Fri" },
  { value: "sat", label: "Sat" },
  { value: "sun", label: "Sun" },
] as const;

export type Weekday = (typeof WEEKDAYS)[number]["value"];

export const CATEGORY_COLORS = [
  { value: "brand", label: "Blue" },
  { value: "emerald", label: "Green" },
  { value: "blush", label: "Pink" },
  { value: "amber", label: "Amber" },
  { value: "violet", label: "Violet" },
  { value: "sky", label: "Sky" },
] as const;

export type CategoryColor = (typeof CATEGORY_COLORS)[number]["value"];

export type ActivityCategory = {
  id: string;
  name: string;
  color: CategoryColor;
  isActive: boolean;
};

export type ActivitySchedule = {
  id: string;
  title: string;
  categoryId: string;
  categoryName: string;
  categoryColor: CategoryColor;
  description: string | null;
  venue: string | null;
  startTime: string;
  endTime: string;
  weekdays: Weekday[];
  startsOn: string;
  endsOn: string | null;
};

export type CalendarOccurrence = {
  id: string;
  date: string;
  title: string;
  venue: string | null;
  sortKey: string;
  timeLabel: string;
  categoryId: string;
  categoryName: string;
  categoryColor: CategoryColor;
};

export type ActivityAttendanceRecord = {
  id: string;
  scheduleId: string;
  occursOn: string;
  childId: string;
  childCode: string;
  childName: string;
  status: "attended" | "absent";
};

export type ChildCalendarHistoryItem = {
  id: string;
  title: string;
  date: string;
  status: string;
  href: string;
};
