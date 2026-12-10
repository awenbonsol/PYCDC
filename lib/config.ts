export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/**
 * Supabase credentials are required. When they are missing the app does not
 * fall back to mock data — it shows a setup message instead.
 */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
