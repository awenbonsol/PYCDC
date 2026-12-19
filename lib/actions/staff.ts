"use server";

import { revalidatePath } from "next/cache";

import { getStaffUser } from "@/lib/auth";
import {
  createRegistrationInvite,
  revokeRegistrationInvite,
} from "@/lib/data/staff";
import { inviteExpiryMs } from "@/lib/registration";
import type { Role } from "@/lib/types";

export type StaffActionState = {
  error?: string;
  ok?: boolean;
  created?: {
    token: string;
    role: Role;
    expiresAt: string;
    note: string | null;
  };
};

async function requireAdmin(): Promise<string | null> {
  const user = await getStaffUser();
  if (!user) return "Your session has expired. Please sign in again.";
  if (!user.hasStaffProfile) {
    return "Your account isn’t linked to a staff profile yet.";
  }
  if (user.role !== "admin") {
    return "Only admins can manage staff registration links.";
  }
  return null;
}

export async function createInviteAction(
  _state: StaffActionState,
  formData: FormData,
): Promise<StaffActionState> {
  const denied = await requireAdmin();
  if (denied) return { error: denied };

  const user = await getStaffUser();
  if (!user) return { error: "Your session has expired. Please sign in again." };

  const role: Role =
    String(formData.get("role") ?? "staff").trim() === "admin"
      ? "admin"
      : "staff";
  const expiry = String(formData.get("expiry") ?? "24h").trim();
  const expiryMs = inviteExpiryMs(expiry);
  if (!expiryMs) return { error: "Choose how long the link should stay valid." };

  const noteRaw = String(formData.get("note") ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (noteRaw.length > 120) {
    return { error: "Keep the note under 120 characters." };
  }

  const expiresAt = new Date(Date.now() + expiryMs).toISOString();

  try {
    const invite = await createRegistrationInvite({
      role,
      note: noteRaw || null,
      expiresAt,
      createdBy: user.id,
    });

    revalidatePath("/staff");

    return {
      ok: true,
      created: {
        token: invite.token,
        role: invite.role,
        expiresAt: invite.expiresAt,
        note: invite.note,
      },
    };
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Something went wrong while creating the link.",
    };
  }
}

export async function revokeInviteAction(
  _state: StaffActionState,
  formData: FormData,
): Promise<StaffActionState> {
  const denied = await requireAdmin();
  if (denied) return { error: denied };

  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { error: "Missing registration link." };

  try {
    await revokeRegistrationInvite(id);
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Something went wrong while revoking the link.",
    };
  }

  revalidatePath("/staff");
  return { ok: true };
}
