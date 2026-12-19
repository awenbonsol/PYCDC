"use server";

import { redirect } from "next/navigation";

import { isSupabaseConfigured } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { error?: string; notice?: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function authenticate(
  _state: LoginState,
  formData: FormData,
): Promise<LoginState> {
  if (!isSupabaseConfigured) {
    return {
      error:
        "Supabase is not configured. Add your project keys to .env.local and rebuild.",
    };
  }

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Enter your email and password." };
  }

  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return { error: "Enter a valid email address." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return { error: "Incorrect email or password. Please try again." };
  }

  const { data: profile, error: profileError } = await supabase
    .from("staff_profiles")
    .select("role, full_name, is_active")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError) {
    await supabase.auth.signOut();
    return {
      error: `Could not verify your staff profile. Make sure supabase/schema.sql has been run. (${profileError.message})`,
    };
  }

  if (!profile) {
    await supabase.auth.signOut();
    return {
      error:
        "This account isn’t linked to a PYCDC staff profile. Ask an admin for a registration link.",
    };
  }

  if (profile.is_active === false) {
    await supabase.auth.signOut();
    return {
      error: "This account has been deactivated. Ask an admin to reactivate it.",
    };
  }

  redirect("/children");
}
