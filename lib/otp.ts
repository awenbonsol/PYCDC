/**
 * Supabase's email OTP length is configurable (6–10 digits). Accept the full
 * range so projects using 8-digit codes (or any other valid length) work.
 */
export const OTP_MIN_LENGTH = 6;
export const OTP_MAX_LENGTH = 10;

export const OTP_FORMAT_MESSAGE = "Enter the numeric code from your email.";

/** Keep only digits and cap the value at the maximum OTP length. */
export function normalizeOtpCode(value: string): string {
  return value.replace(/\D/g, "").slice(0, OTP_MAX_LENGTH);
}

export function isValidOtpFormat(code: string): boolean {
  return /^\d{6,10}$/.test(code);
}
