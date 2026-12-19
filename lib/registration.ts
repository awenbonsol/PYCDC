import type { Role } from "@/lib/types";

export type InviteReason = "not_found" | "revoked" | "used" | "expired" | null;

export type InviteStatus = {
  valid: boolean;
  role: Role;
  expiresAt: string | null;
  reason: InviteReason;
};

const REASONS: readonly InviteReason[] = [
  "not_found",
  "revoked",
  "used",
  "expired",
  null,
];

/** Normalise the jsonb payload returned by public.registration_invite_status(). */
export function parseInviteStatus(data: unknown): InviteStatus {
  let payload: unknown = data;

  if (typeof payload === "string") {
    try {
      payload = JSON.parse(payload);
    } catch {
      payload = null;
    }
  }

  if (!payload || typeof payload !== "object") {
    return { valid: false, role: "staff", expiresAt: null, reason: "not_found" };
  }

  const record = payload as Record<string, unknown>;
  const role: Role = record.role === "admin" ? "admin" : "staff";
  const rawReason =
    typeof record.reason === "string" ? (record.reason as InviteReason) : null;
  const reason = REASONS.includes(rawReason) ? rawReason : null;
  const expiresAt =
    typeof record.expires_at === "string" ? record.expires_at : null;

  return {
    valid: record.valid === true && reason === null,
    role,
    expiresAt,
    reason: record.valid === true ? null : reason ?? "not_found",
  };
}

export function inviteErrorMessage(reason: InviteReason): string {
  switch (reason) {
    case "expired":
      return "This registration link has expired. Ask a PYCDC admin to create a new one for you.";
    case "used":
      return "This registration link has already been used. Sign in with your account, or ask an admin for a new link.";
    case "revoked":
      return "This registration link was revoked by an admin. Ask them for a new link.";
    default:
      return "This registration link is invalid. Check that you copied the full link, or ask a PYCDC admin for a new one.";
  }
}

export const INVITE_EXPIRY_OPTIONS = [
  { value: "1h", label: "1 hour", ms: 60 * 60 * 1000 },
  { value: "6h", label: "6 hours", ms: 6 * 60 * 60 * 1000 },
  { value: "24h", label: "24 hours", ms: 24 * 60 * 60 * 1000 },
  { value: "3d", label: "3 days", ms: 3 * 24 * 60 * 60 * 1000 },
  { value: "7d", label: "7 days", ms: 7 * 24 * 60 * 60 * 1000 },
] as const;

export type InviteExpiry = (typeof INVITE_EXPIRY_OPTIONS)[number]["value"];

export function inviteExpiryMs(value: string): number | null {
  return INVITE_EXPIRY_OPTIONS.find((option) => option.value === value)?.ms ?? null;
}
