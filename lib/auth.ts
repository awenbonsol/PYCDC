import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/config";
import type { StaffUser } from "@/lib/types";

export async function getStaffUser(): Promise<StaffUser | null> {
  if (!isSupabaseConfigured) return null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  // RLS lets a user read their own row, so this is safe even before linking.
  const { data: profile } = await supabase
    .from("staff_profiles")
    .select("full_name, role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  const hasStaffProfile = Boolean(profile?.is_active);

  return {
    id: user.id,
    email: user.email ?? "",
    fullName: profile?.full_name ?? user.email ?? "Staff",
    role: profile?.role === "admin" ? "admin" : "staff",
    hasStaffProfile,
  };
}
