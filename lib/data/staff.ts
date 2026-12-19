import { randomBytes } from "node:crypto";

import { createClient } from "@/lib/supabase/server";
import type {
  RegistrationInvite,
  RegistrationInviteStatus,
  Role,
  StaffMember,
} from "@/lib/types";

type DbStaffMember = {
  id: string;
  full_name: string;
  email: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
};

type DbRegistrationInvite = {
  id: string;
  token: string;
  role: string;
  note: string | null;
  expires_at: string;
  used_at: string | null;
  revoked_at: string | null;
  created_at: string;
};

function inviteStatus(row: DbRegistrationInvite): RegistrationInviteStatus {
  if (row.revoked_at) return "revoked";
  if (row.used_at) return "used";
  if (new Date(row.expires_at).getTime() <= Date.now()) return "expired";
  return "active";
}

function toInvite(row: DbRegistrationInvite): RegistrationInvite {
  return {
    id: row.id,
    token: row.token,
    role: row.role === "admin" ? "admin" : "staff",
    note: row.note,
    status: inviteStatus(row),
    expiresAt: row.expires_at,
    usedAt: row.used_at,
    revokedAt: row.revoked_at,
    createdAt: row.created_at,
  };
}

export async function listStaffMembers(): Promise<StaffMember[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_profiles")
    .select("id, full_name, email, role, is_active, created_at")
    .order("created_at", { ascending: true });

  if (error) throw new Error(`Could not load staff accounts: ${error.message}`);

  return ((data ?? []) as DbStaffMember[]).map((row) => ({
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role === "admin" ? "admin" : "staff",
    isActive: row.is_active,
    createdAt: row.created_at,
  }));
}

export async function listRegistrationInvites(): Promise<RegistrationInvite[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("registration_invites")
    .select(
      "id, token, role, note, expires_at, used_at, revoked_at, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    throw new Error(`Could not load registration links: ${error.message}`);
  }

  return ((data ?? []) as DbRegistrationInvite[]).map(toInvite);
}

export async function createRegistrationInvite(values: {
  role: Role;
  note: string | null;
  expiresAt: string;
  createdBy: string;
}): Promise<RegistrationInvite> {
  const supabase = await createClient();
  const token = randomBytes(24).toString("base64url");

  const { data, error } = await supabase
    .from("registration_invites")
    .insert({
      token,
      role: values.role,
      note: values.note,
      expires_at: values.expiresAt,
      created_by: values.createdBy,
    })
    .select(
      "id, token, role, note, expires_at, used_at, revoked_at, created_at",
    )
    .single();

  if (error || !data) {
    throw new Error(
      `Could not create the registration link: ${error?.message ?? "unknown error"}`,
    );
  }

  return toInvite(data as DbRegistrationInvite);
}

export async function revokeRegistrationInvite(id: string): Promise<void> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("registration_invites")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id)
    .is("used_at", null)
    .is("revoked_at", null)
    .select("id");

  if (error) {
    throw new Error(`Could not revoke the registration link: ${error.message}`);
  }

  if (!data || data.length === 0) {
    throw new Error(
      "That link is no longer active. Refresh the page to see its latest status.",
    );
  }
}
