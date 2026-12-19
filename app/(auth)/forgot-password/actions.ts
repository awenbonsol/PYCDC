"use server";

import { redirect } from "next/navigation";

import { isSupabaseConfigured } from "@/lib/config";
import {
  isValidOtpFormat,
  normalizeOtpCode,
  OTP_FORMAT_MESSAGE,
} from "@/lib/otp";
import { createClient } from "@/lib/supabase/server";

export type RequestResetState = {
  error?: string;
  sentTo?: string;
};

export type ResetPasswordState = {
  error?: string;
};

export type ResendResetState = {
  error?: string;
  notice?: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function configError() {
  return {
    error:
      "Supabase is not configured. Add your project keys to .env.local and rebuild.",
  };
}

function sendError(message: string) {
  if (/rate limit|too many/i.test(message)) {
    return "Too many attempts. Wait a moment and try again.";
  }
  return `Could not send the reset code. (${message})`;
}

export async function requestResetCode(
  _state: RequestResetState,
  formData: FormData,
): Promise<RequestResetState> {
  if (!isSupabaseConfigured) return configError();

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email || !EMAIL_PATTERN.test(email) || email.length > 254) {
    return { error: "Enter a valid email address." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email);

  if (error) return { error: sendError(error.message) };

  return { sentTo: email };
}

export async function resendResetCode(
  _state: ResendResetState,
  formData: FormData,
): Promise<ResendResetState> {
  if (!isSupabaseConfigured) return configError();

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email || !EMAIL_PATTERN.test(email) || email.length > 254) {
    return { error: "Enter a valid email address." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email);

  if (error) return { error: sendError(error.message) };

  return {
    notice: "A new reset code was sent. Check your inbox and spam folder.",
  };
}

export async function resetPasswordWithCode(
  _state: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  if (!isSupabaseConfigured) return configError();

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const code = normalizeOtpCode(String(formData.get("code") ?? ""));
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");

  if (!email || !EMAIL_PATTERN.test(email) || email.length > 254) {
    return { error: "Go back and enter a valid email address." };
  }
  if (!isValidOtpFormat(code)) {
    return { error: OTP_FORMAT_MESSAGE };
  }
  if (password.length < 8) {
    return { error: "Use a password with at least 8 characters." };
  }
  if (password !== confirmPassword) {
    return { error: "The passwords do not match." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token: code,
    type: "recovery",
  });

  if (error || !data.session) {
    if (error && /rate limit|too many/i.test(error.message)) {
      return { error: "Too many attempts. Wait a moment and try again." };
    }
    return {
      error:
        "That code is incorrect or expired. Request a new code and try again.",
    };
  }

  const { error: updateError } = await supabase.auth.updateUser({ password });

  if (updateError) {
    await supabase.auth.signOut();
    if (/should be different|same as/i.test(updateError.message)) {
      return { error: "Choose a new password that is different from the old one." };
    }
    if (/password/i.test(updateError.message)) {
      return { error: "Use a password with at least 8 characters." };
    }
    return { error: `Could not update your password. (${updateError.message})` };
  }

  await supabase.auth.signOut();
  redirect("/login?reset=1");
}
