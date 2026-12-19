"use server";

import { redirect } from "next/navigation";

import { isSupabaseConfigured } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";

export type LoginState = { error?: string; notice?: string };

type AuthMode = "signin" | "signup";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function modeFrom(formData: FormData): AuthMode {
  return String(formData.get("mode") ?? "signin").trim() === "signup"
    ? "signup"
    : "signin";
}

function roleFrom(formData: FormData): Role {
  return String(formData.get("role") ?? "staff").trim() === "admin"
    ? "admin"
    : "staff";
}

function roleLabel(role: Role) {
  return role === "admin" ? "Admin" : "Staff";
}

function signUpError(message: string) {
  if (/already registered|already exists/i.test(message)) {
    return "An account with this email already exists. Switch to “Sign in”.";
  }
  if (/signups not allowed|signup.*disabled/i.test(message)) {
    return "New sign-ups are disabled in Supabase. Enable Authentication → Sign In / Providers → “Allow new users to sign up”, or ask an admin to create your account.";
  }
  if (/password/i.test(message)) {
    return "Use a password with at least 8 characters.";
  }
  return message;
}

const PROFILE_INSERT_HINT =
  "Your login exists, but the staff profile could not be created. Make sure the “Users can create their own staff profile” policy from supabase/schema.sql has been run.";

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

  const mode = modeFrom(formData);
  const role = roleFrom(formData);
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("full_name") ?? "")
    .trim()
    .replace(/\s+/g, " ");

  if (!email || !password) {
    return { error: "Enter your email and password." };
  }

  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return { error: "Enter a valid email address." };
  }

  const supabase = await createClient();

  if (mode === "signup") {
    if (!fullName) return { error: "Enter the staff member’s full name." };
    if (password.length < 8) {
      return { error: "Use a password with at least 8 characters." };
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, role } },
    });

    if (error) return { error: signUpError(error.message) };

    // Email confirmation on: no session yet, so the profile is created on the
    // first successful sign-in from the metadata saved above.
    if (!data.session || !data.user) {
      return {
        notice: `Account created. Check ${email} to confirm it, then sign in as ${roleLabel(role)}.`,
      };
    }

    const { error: profileError } = await supabase
      .from("staff_profiles")
      .insert({
        id: data.user.id,
        full_name: fullName,
        role,
        is_active: true,
      });

    if (profileError) {
      await supabase.auth.signOut();
      return { error: `${PROFILE_INSERT_HINT} (${profileError.message})` };
    }

    redirect("/children");
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return { error: "Incorrect email or password. Please try again." };
  }

  const { data: profile } = await supabase
    .from("staff_profiles")
    .select("role, full_name, is_active")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profile && profile.is_active === false) {
    await supabase.auth.signOut();
    return {
      error: "This account has been deactivated. Ask an admin to reactivate it.",
    };
  }

  if (!profile) {
    const meta = (data.user.user_metadata ?? {}) as {
      full_name?: string;
      role?: string;
    };
    const metaRole: Role | null =
      meta.role === "admin" || meta.role === "staff" ? meta.role : null;
    const accountRole = metaRole ?? role;

    if (metaRole && metaRole !== role) {
      await supabase.auth.signOut();
      return {
        error: `This account is registered as ${roleLabel(metaRole)}. Choose ${roleLabel(metaRole)} above and sign in again.`,
      };
    }

    // First sign-in for an account that has no staff profile yet (for example
    // one created in the Supabase dashboard). Bootstrap it with the chosen role.
    const { error: profileError } = await supabase
      .from("staff_profiles")
      .insert({
        id: data.user.id,
        full_name: meta.full_name ?? email.split("@")[0],
        role: accountRole,
        is_active: true,
      });

    if (profileError) {
      await supabase.auth.signOut();
      return { error: `${PROFILE_INSERT_HINT} (${profileError.message})` };
    }

    redirect("/children");
  }

  if (profile.role !== role) {
    await supabase.auth.signOut();
    return {
      error: `This account is registered as ${roleLabel(profile.role as Role)}. Choose ${roleLabel(profile.role as Role)} above and sign in again.`,
    };
  }

  redirect("/children");
}