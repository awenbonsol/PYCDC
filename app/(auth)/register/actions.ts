"use server";

import { redirect } from "next/navigation";

import { isSupabaseConfigured } from "@/lib/config";
import {
  isValidOtpFormat,
  normalizeOtpCode,
  OTP_FORMAT_MESSAGE,
} from "@/lib/otp";
import {
  inviteErrorMessage,
  parseInviteStatus,
  type InviteStatus,
} from "@/lib/registration";
import { createClient } from "@/lib/supabase/server";

export type StartRegistrationState = {
  error?: string;
  pendingVerification?: { email: string; fullName: string };
};

export type VerifyRegistrationState = {
  error?: string;
};

export type ResendRegistrationState = {
  error?: string;
  notice?: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function readInviteStatus(
  supabase: Awaited<ReturnType<typeof createClient>>,
  token: string,
): Promise<{ status: InviteStatus; failed: boolean }> {
  if (!token) {
    return {
      status: { valid: false, role: "staff", expiresAt: null, reason: "not_found" },
      failed: false,
    };
  }

  const { data, error } = await supabase.rpc("registration_invite_status", {
    p_token: token,
  });

  if (error) {
    return {
      status: { valid: false, role: "staff", expiresAt: null, reason: "not_found" },
      failed: true,
    };
  }

  return { status: parseInviteStatus(data), failed: false };
}

function signUpError(message: string) {
  if (/already registered|already exists|user already/i.test(message)) {
    return "An account with this email already exists. Sign in instead, or use “Forgot password”.";
  }
  if (/signups not allowed|signup.*disabled|not allowed/i.test(message)) {
    return "New sign-ups are disabled in Supabase. Enable Authentication → Sign In / Providers → “Allow new users to sign up” so invited staff can register.";
  }
  if (/password/i.test(message)) {
    return "Use a password with at least 8 characters.";
  }
  if (/rate limit|too many/i.test(message)) {
    return "Too many attempts. Wait a moment and try again.";
  }
  return message;
}

export async function startRegistration(
  _state: StartRegistrationState,
  formData: FormData,
): Promise<StartRegistrationState> {
  if (!isSupabaseConfigured) {
    return {
      error:
        "Supabase is not configured. Add your project keys to .env.local and rebuild.",
    };
  }

  const token = String(formData.get("token") ?? "").trim();
  const fullName = String(formData.get("full_name") ?? "")
    .trim()
    .replace(/\s+/g, " ");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");

  if (!fullName || fullName.length < 2) {
    return { error: "Enter your full name." };
  }
  if (fullName.length > 120) {
    return { error: "Your full name is too long." };
  }
  if (!email || !EMAIL_PATTERN.test(email) || email.length > 254) {
    return { error: "Enter a valid email address." };
  }
  if (password.length < 8) {
    return { error: "Use a password with at least 8 characters." };
  }
  if (password !== confirmPassword) {
    return { error: "The passwords do not match." };
  }

  const supabase = await createClient();
  const { status, failed } = await readInviteStatus(supabase, token);

  if (failed) {
    return {
      error:
        "Could not check this registration link. Make sure supabase/schema.sql has been run, then reload the page.",
    };
  }
  if (!status.valid) {
    return { error: inviteErrorMessage(status.reason) };
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });

  if (error) return { error: signUpError(error.message) };

  // With email enumeration protection on, an existing account comes back as a
  // user with no identities and no error. Stop before showing the code step.
  if (
    data.user &&
    Array.isArray(data.user.identities) &&
    data.user.identities.length === 0
  ) {
    return {
      error:
        "An account with this email already exists. Sign in instead, or use “Forgot password”.",
    };
  }

  // Email confirmation disabled in Supabase: a session is returned immediately
  // and no code is emailed. Complete registration right away instead.
  if (data.session && data.user) {
    const { error: completeError } = await supabase.rpc(
      "complete_registration",
      {
        p_token: token,
        p_full_name: fullName,
      },
    );

    if (completeError) {
      await supabase.auth.signOut();
      return { error: completeError.message };
    }

    redirect("/children");
  }

  return { pendingVerification: { email, fullName } };
}

export async function verifyRegistration(
  _state: VerifyRegistrationState,
  formData: FormData,
): Promise<VerifyRegistrationState> {
  if (!isSupabaseConfigured) {
    return {
      error:
        "Supabase is not configured. Add your project keys to .env.local and rebuild.",
    };
  }

  const token = String(formData.get("token") ?? "").trim();
  const fullName = String(formData.get("full_name") ?? "")
    .trim()
    .replace(/\s+/g, " ");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const code = normalizeOtpCode(String(formData.get("code") ?? ""));

  if (!email || !EMAIL_PATTERN.test(email)) {
    return { error: "Go back and enter a valid email address." };
  }
  if (!fullName || fullName.length < 2) {
    return { error: "Go back and enter your full name." };
  }
  if (!isValidOtpFormat(code)) {
    return { error: OTP_FORMAT_MESSAGE };
  }

  const supabase = await createClient();
  const { status, failed } = await readInviteStatus(supabase, token);

  if (failed) {
    return {
      error:
        "Could not check this registration link. Make sure supabase/schema.sql has been run, then reload the page.",
    };
  }
  if (!status.valid) {
    return { error: inviteErrorMessage(status.reason) };
  }

  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token: code,
    type: "signup",
  });

  if (error || !data.session || !data.user) {
    if (error && /rate limit|too many/i.test(error.message)) {
      return { error: "Too many attempts. Wait a moment and try again." };
    }
    return {
      error:
        "That code is incorrect or expired. Check the latest email and try again.",
    };
  }

  const { error: completeError } = await supabase.rpc("complete_registration", {
    p_token: token,
    p_full_name: fullName,
  });

  if (completeError) {
    await supabase.auth.signOut();
    return { error: completeError.message };
  }

  redirect("/children");
}

export async function resendRegistrationCode(
  _state: ResendRegistrationState,
  formData: FormData,
): Promise<ResendRegistrationState> {
  if (!isSupabaseConfigured) {
    return {
      error:
        "Supabase is not configured. Add your project keys to .env.local and rebuild.",
    };
  }

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email || !EMAIL_PATTERN.test(email) || email.length > 254) {
    return { error: "Enter a valid email address." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
  });

  if (error) {
    if (/rate limit|too many/i.test(error.message)) {
      return { error: "Too many attempts. Wait a moment and try again." };
    }
    return { error: `Could not resend the code. (${error.message})` };
  }

  return {
    notice: "A new confirmation code was sent. Check your inbox and spam folder.",
  };
}
