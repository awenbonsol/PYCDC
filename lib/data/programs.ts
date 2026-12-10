import { createClient } from "@/lib/supabase/server";
import type { ProgramTrack } from "@/lib/types";

type DbProgramTrack = {
  code: string;
  name: string;
  description: string | null;
  is_active: boolean;
};

function toTrack(row: DbProgramTrack): ProgramTrack {
  return {
    code: row.code,
    name: row.name,
    description: row.description,
    isActive: row.is_active,
  };
}

function slugify(name: string) {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
  return base || "track";
}

export async function listProgramTracks(options?: {
  activeOnly?: boolean;
}): Promise<ProgramTrack[]> {
  const supabase = await createClient();
  let query = supabase
    .from("program_tracks")
    .select("code, name, description, is_active")
    .order("name");

  if (options?.activeOnly) query = query.eq("is_active", true);

  const { data, error } = await query;
  if (error) throw new Error(`Could not load program tracks: ${error.message}`);
  return ((data ?? []) as DbProgramTrack[]).map(toTrack);
}

export async function getProgramTrack(
  code: string,
): Promise<ProgramTrack | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("program_tracks")
    .select("code, name, description, is_active")
    .eq("code", code)
    .maybeSingle();

  if (error) throw new Error(`Could not load the program track: ${error.message}`);
  return data ? toTrack(data as DbProgramTrack) : null;
}

export async function listProgramTracksWithCounts(): Promise<ProgramTrack[]> {
  const supabase = await createClient();
  const [{ data: tracks, error }, { data: children, error: childError }] =
    await Promise.all([
      supabase
        .from("program_tracks")
        .select("code, name, description, is_active")
        .order("name"),
      supabase.from("children").select("program"),
    ]);

  if (error) throw new Error(`Could not load program tracks: ${error.message}`);
  if (childError) throw new Error(`Could not count children: ${childError.message}`);

  const counts = new Map<string, number>();
  for (const row of children ?? []) {
    const code = (row as { program: string | null }).program;
    if (code) counts.set(code, (counts.get(code) ?? 0) + 1);
  }

  return ((tracks ?? []) as DbProgramTrack[]).map((row) => ({
    ...toTrack(row),
    childCount: counts.get(row.code) ?? 0,
  }));
}

async function assertNameAvailable(name: string, ignoreCode?: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("program_tracks")
    .select("code, name");

  if (error) throw new Error(error.message);

  const clash = (data ?? []).find(
    (row) =>
      row.code !== ignoreCode &&
      String(row.name).trim().toLowerCase() === name.trim().toLowerCase(),
  );
  if (clash) {
    throw new Error(`A track named “${clash.name}” already exists.`);
  }
}

export async function createProgramTrack(values: {
  name: string;
  description: string;
}): Promise<ProgramTrack> {
  await assertNameAvailable(values.name);

  const supabase = await createClient();
  const base = slugify(values.name);
  const { data: existing, error: existingError } = await supabase
    .from("program_tracks")
    .select("code")
    .like("code", `${base}%`);

  if (existingError) throw new Error(existingError.message);

  const taken = new Set((existing ?? []).map((row) => row.code));
  let code = base;
  let suffix = 2;
  while (taken.has(code)) {
    code = `${base}_${suffix}`;
    suffix += 1;
  }

  const { data, error } = await supabase
    .from("program_tracks")
    .insert({
      code,
      name: values.name,
      description: values.description || null,
      is_active: true,
    })
    .select("code, name, description, is_active")
    .single();

  if (error || !data) {
    throw new Error(`Could not create the program track: ${error?.message}`);
  }

  return toTrack(data as DbProgramTrack);
}

export async function updateProgramTrack(
  code: string,
  values: { name: string; description: string; isActive: boolean },
): Promise<void> {
  await assertNameAvailable(values.name, code);

  const supabase = await createClient();
  const { error } = await supabase
    .from("program_tracks")
    .update({
      name: values.name,
      description: values.description || null,
      is_active: values.isActive,
    })
    .eq("code", code);

  if (error) throw new Error(`Could not update the program track: ${error.message}`);
}

export async function deleteProgramTrack(code: string): Promise<void> {
  const supabase = await createClient();
  const { count, error: countError } = await supabase
    .from("children")
    .select("id", { count: "exact", head: true })
    .eq("program", code);

  if (countError) throw new Error(countError.message);
  if ((count ?? 0) > 0) {
    throw new Error(
      `This track is used by ${count} child${count === 1 ? "" : "ren"}. Deactivate it instead so existing records keep their history.`,
    );
  }

  const { error } = await supabase
    .from("program_tracks")
    .delete()
    .eq("code", code);

  if (error) throw new Error(`Could not delete the program track: ${error.message}`);
}
