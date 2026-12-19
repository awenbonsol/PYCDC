export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function initials(firstName: string, lastName: string) {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

export function fullName(firstName: string, lastName: string) {
  return `${firstName} ${lastName}`.trim();
}

export function nameInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PY";
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateTimeLong(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Manila",
  });
}

export function getAge(birthdate: string) {
  const birth = new Date(`${birthdate}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age;
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function statusLabel(value: string) {
  switch (value) {
    case "active":
      return "Active";
    case "graduated":
      return "Graduated";
    case "withdrawn":
      return "Withdrawn";
    default:
      return value;
  }
}

const PROGRAM_TONES = [
  "bg-brand-50 text-brand-700 ring-1 ring-brand-100",
  "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100",
  "bg-blush-50 text-blush-700 ring-1 ring-blush-100",
  "bg-amber-50 text-amber-700 ring-1 ring-amber-100",
  "bg-violet-50 text-violet-700 ring-1 ring-violet-100",
  "bg-sky-50 text-sky-700 ring-1 ring-sky-100",
] as const;

const PROGRAM_GRADIENTS = [
  "from-brand-400 to-brand-600",
  "from-emerald-400 to-emerald-600",
  "from-blush-400 to-blush-600",
  "from-amber-400 to-amber-600",
  "from-violet-400 to-violet-600",
  "from-sky-400 to-sky-600",
] as const;

/** Stable colour per track code so new tracks get a consistent badge. */
function toneIndex(code: string) {
  let hash = 0;
  for (let index = 0; index < code.length; index += 1) {
    hash = (hash * 31 + code.charCodeAt(index)) >>> 0;
  }
  return hash % PROGRAM_TONES.length;
}

export function programBadgeClass(code: string) {
  return PROGRAM_TONES[toneIndex(code)];
}

export function programGradient(code: string) {
  return PROGRAM_GRADIENTS[toneIndex(code)];
}

export function programName(
  tracks: Array<{ code: string; name: string }>,
  code: string,
) {
  return tracks.find((track) => track.code === code)?.name ?? code;
}


export function statusBadgeClass(value: string) {
  switch (value) {
    case "active":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100";
    case "graduated":
      return "bg-brand-50 text-brand-700 ring-1 ring-brand-100";
    case "withdrawn":
      return "bg-slate-100 text-slate-600 ring-1 ring-slate-200";
    default:
      return "bg-slate-100 text-slate-600 ring-1 ring-slate-200";
  }
}
