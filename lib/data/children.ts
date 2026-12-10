import { createClient } from "@/lib/supabase/server";
import type { ChildFormValues } from "@/lib/validation/child";
import type {
  ChildDetail,
  ChildListItem,
  ChildStatus,
  Sex,
} from "@/lib/types";

export type ChildFilters = {
  q?: string;
  program?: string;
  status?: string;
  sex?: string;
  age?: string;
};

const AGE_BANDS: Record<string, [number, number]> = {
  "0-5": [0, 5],
  "6-9": [6, 9],
  "10-14": [10, 14],
  "15-18": [15, 18],
  "19-plus": [19, 120],
};

type DbFamily = {
  guardian_name: string;
  relationship: string;
  contact: string | null;
  barangay: string | null;
  household_size: number | null;
  income_bracket: string | null;
};

type DbChild = {
  id: string;
  code: string;
  first_name: string;
  last_name: string;
  birthdate: string;
  sex: Sex;
  program: string;
  status: ChildStatus;
  enrolled_at: string;
  photo_path: string | null;
  school: string | null;
  grade_level: string | null;
  created_at: string;
  families: DbFamily | DbFamily[] | null;
  child_health?:
    | { blood_type: string | null; allergies: string | null; notes: string | null }
    | Array<{ blood_type: string | null; allergies: string | null; notes: string | null }>
    | null;
};

function firstRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function toListItem(child: DbChild, photoUrl: string | null): ChildListItem {
  const family = firstRelation(child.families);
  return {
    id: child.id,
    code: child.code,
    firstName: child.first_name,
    lastName: child.last_name,
    birthdate: child.birthdate,
    sex: child.sex,
    program: child.program,
    status: child.status,
    enrolledAt: child.enrolled_at,
    photoUrl,
    guardianName: family?.guardian_name ?? null,
  };
}

async function signedUrlMap(paths: Array<string | null>) {
  const unique = [...new Set(paths.filter((path): path is string => Boolean(path)))];
  const map = new Map<string, string | null>();
  if (unique.length === 0) return map;

  const supabase = await createClient();
  const { data } = await supabase.storage
    .from("child-photos")
    .createSignedUrls(unique, 60 * 60);

  for (const entry of data ?? []) {
    if (entry.path) map.set(entry.path, entry.signedUrl ?? null);
  }
  return map;
}

export async function listChildren(filters: ChildFilters): Promise<ChildListItem[]> {
  const supabase = await createClient();
  let query = supabase
    .from("children")
    .select(
      "id, code, first_name, last_name, birthdate, sex, program, status, enrolled_at, photo_path, created_at, families(guardian_name)",
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (filters.q) {
    const safe = filters.q.replace(/[%,()]/g, " ").trim();
    if (safe) {
      query = query.or(
        `first_name.ilike.%${safe}%,last_name.ilike.%${safe}%,code.ilike.%${safe}%`,
      );
    }
  }
  if (filters.program) query = query.eq("program", filters.program);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.sex) query = query.eq("sex", filters.sex);

  const band = filters.age ? AGE_BANDS[filters.age] : undefined;
  if (band) {
    const now = new Date();
    const youngerBound = new Date(
      now.getFullYear() - band[0],
      now.getMonth(),
      now.getDate(),
    );
    const olderBound = new Date(
      now.getFullYear() - (band[1] + 1),
      now.getMonth(),
      now.getDate(),
    );
    olderBound.setDate(olderBound.getDate() + 1);
    query = query
      .gte("birthdate", olderBound.toISOString().slice(0, 10))
      .lte("birthdate", youngerBound.toISOString().slice(0, 10));
  }

  const { data, error } = await query;
  if (error) throw new Error(`Could not load children: ${error.message}`);

  const rows = (data ?? []) as unknown as DbChild[];
  const urls = await signedUrlMap(rows.map((row) => row.photo_path));
  return rows.map((row) =>
    toListItem(row, row.photo_path ? urls.get(row.photo_path) ?? null : null),
  );
}

export async function getChild(id: string): Promise<ChildDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("children")
    .select("*, families(*), child_health(*)")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(`Could not load child: ${error.message}`);
  if (!data) return null;

  const row = data as unknown as DbChild;
  const listItem = toListItem(row, null);
  const family = firstRelation(row.families);
  const health = firstRelation(row.child_health);

  let photoUrl: string | null = null;
  if (row.photo_path) {
    const urls = await signedUrlMap([row.photo_path]);
    photoUrl = urls.get(row.photo_path) ?? null;
  }

  return {
    ...listItem,
    photoUrl,
    school: row.school,
    gradeLevel: row.grade_level,
    family: family
      ? {
          guardianName: family.guardian_name,
          relationship: family.relationship,
          contact: family.contact,
          barangay: family.barangay,
          householdSize: family.household_size,
          incomeBracket: family.income_bracket,
        }
      : null,
    health: health
      ? {
          bloodType: health.blood_type,
          allergies: health.allergies,
          notes: health.notes,
        }
      : null,
    createdAt: row.created_at,
  };
}

function nullable(value: string) {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

async function nextChildCode() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("children").select("code");
  if (error) throw new Error(`Could not generate a child code: ${error.message}`);

  const highest = (data ?? []).reduce((max, row) => {
    const match = /^PH0256-(\d+)$/.exec(row.code ?? "");
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);

  return `PH0256-${String(highest + 1).padStart(4, "0")}`;
}

function photoExtension(file: File) {
  switch (file.type) {
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      return "jpg";
  }
}

export async function createChild(
  values: ChildFormValues,
  photo: File | null,
  staffId: string | null,
): Promise<string> {
  const family = {
    guardianName: values.guardian_name,
    relationship: values.relationship || "Guardian",
    contact: nullable(values.contact),
    barangay: nullable(values.barangay),
    householdSize: values.household_size ?? null,
    incomeBracket: nullable(values.income_bracket),
  };
  const health = {
    bloodType: nullable(values.blood_type),
    allergies: nullable(values.allergies),
    notes: nullable(values.health_notes),
  };

  const supabase = await createClient();
  const id = crypto.randomUUID();
  let photoPath: string | null = null;

  if (photo) {
    const path = `${id}/profile.${photoExtension(photo)}`;
    const { error: uploadError } = await supabase.storage
      .from("child-photos")
      .upload(path, photo, { contentType: photo.type, upsert: true });
    if (uploadError) {
      throw new Error(`Could not upload the photo: ${uploadError.message}`);
    }
    photoPath = path;
  }

  const { data: familyRow, error: familyError } = await supabase
    .from("families")
    .insert({
      guardian_name: family.guardianName,
      relationship: family.relationship,
      contact: family.contact,
      barangay: family.barangay,
      household_size: family.householdSize,
      income_bracket: family.incomeBracket,
    })
    .select("id")
    .single();

  if (familyError || !familyRow) {
    throw new Error(`Could not save the family record: ${familyError?.message}`);
  }

  const code = await nextChildCode();
  const { error: childError } = await supabase.from("children").insert({
    id,
    code,
    first_name: values.first_name,
    last_name: values.last_name,
    birthdate: values.birthdate,
    sex: values.sex,
    program: values.program,
    status: values.status,
    enrolled_at: values.enrolled_at,
    school: nullable(values.school),
    grade_level: nullable(values.grade_level),
    family_id: familyRow.id,
    photo_path: photoPath,
  });

  if (childError) {
    await supabase.from("families").delete().eq("id", familyRow.id);
    if (photoPath) {
      await supabase.storage.from("child-photos").remove([photoPath]);
    }
    throw new Error(`Could not save the child profile: ${childError.message}`);
  }

  if (health.bloodType || health.allergies || health.notes) {
    await supabase.from("child_health").insert({
      child_id: id,
      blood_type: health.bloodType,
      allergies: health.allergies,
      notes: health.notes,
    });
  }

  if (staffId) {
    await supabase.from("status_history").insert({
      child_id: id,
      from_status: null,
      to_status: values.status,
      changed_by: staffId,
    });
  }

  return id;
}
