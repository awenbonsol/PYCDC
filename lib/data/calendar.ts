import { expandSchedules } from "@/lib/calendar/range";
import { createClient } from "@/lib/supabase/server";
import type {
  ActivityAttendanceRecord,
  ActivityCategory,
  ActivitySchedule,
  CalendarOccurrence,
  CategoryColor,
  ChildCalendarHistoryItem,
  Weekday,
} from "@/lib/types";
import { CATEGORY_COLORS, WEEKDAYS } from "@/lib/types";
import type { ActivityScheduleInput } from "@/lib/validation/calendar";
import { fullName } from "@/lib/utils";

type DbCategory = {
  id: string;
  name: string;
  color: string;
  is_active: boolean;
};

type DbCategoryEmbed = {
  id: string;
  name: string;
  color: string;
} | null;

type DbSchedule = {
  id: string;
  title: string;
  category_id: string;
  description: string | null;
  venue: string | null;
  start_time: string;
  end_time: string;
  weekdays: string[];
  starts_on: string;
  ends_on: string | null;
  activity_categories: DbCategoryEmbed | DbCategoryEmbed[];
};

type DbChildEmbed = {
  id: string;
  code: string;
  first_name: string;
  last_name: string;
} | null;

function firstRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function asColor(value: string | null | undefined): CategoryColor {
  const match = CATEGORY_COLORS.find((color) => color.value === value);
  return match?.value ?? "brand";
}

function asWeekdays(values: string[]): Weekday[] {
  const allowed = new Set(WEEKDAYS.map((day) => day.value));
  return WEEKDAYS.map((day) => day.value).filter(
    (day) => values.includes(day) && allowed.has(day),
  );
}

function hhmm(value: string): string {
  return value.slice(0, 5);
}

function toCategory(row: DbCategory): ActivityCategory {
  return {
    id: row.id,
    name: row.name,
    color: asColor(row.color),
    isActive: row.is_active,
  };
}

function toSchedule(row: DbSchedule): ActivitySchedule {
  const category = firstRelation(row.activity_categories);
  return {
    id: row.id,
    title: row.title,
    categoryId: row.category_id,
    categoryName: category?.name ?? "Category",
    categoryColor: asColor(category?.color),
    description: row.description,
    venue: row.venue,
    startTime: hhmm(row.start_time),
    endTime: hhmm(row.end_time),
    weekdays: asWeekdays(row.weekdays ?? []),
    startsOn: row.starts_on,
    endsOn: row.ends_on,
  };
}

const SCHEDULE_COLUMNS =
  "id, title, category_id, description, venue, start_time, end_time, weekdays, starts_on, ends_on, activity_categories(id, name, color)";

function missingTable(message: string) {
  return /does not exist|schema cache|could not find the table/i.test(message);
}

export async function listActivityCategories(options?: {
  activeOnly?: boolean;
}): Promise<ActivityCategory[]> {
  const supabase = await createClient();
  let query = supabase
    .from("activity_categories")
    .select("id, name, color, is_active")
    .order("name");
  if (options?.activeOnly) query = query.eq("is_active", true);
  const { data, error } = await query;
  if (error) throw new Error(`Could not load categories: ${error.message}`);
  return ((data ?? []) as DbCategory[]).map(toCategory);
}

export async function createActivityCategory(input: {
  name: string;
  color: CategoryColor;
}): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("activity_categories").insert({
    name: input.name,
    color: input.color,
  });
  if (error) throw new Error(error.message);
}

export async function updateActivityCategory(
  id: string,
  input: { name: string; color: CategoryColor; isActive: boolean },
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("activity_categories")
    .update({
      name: input.name,
      color: input.color,
      is_active: input.isActive,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteActivityCategory(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("activity_categories").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

function schedulePayload(input: ActivityScheduleInput, userId?: string) {
  return {
    title: input.title,
    category_id: input.categoryId,
    description: input.description || null,
    venue: input.venue || null,
    start_time: input.startTime,
    end_time: input.endTime,
    weekdays: input.weekdays,
    starts_on: input.startsOn,
    ends_on: input.endsOn || null,
    ...(userId ? { created_by: userId } : {}),
  };
}

export async function createActivitySchedule(
  input: ActivityScheduleInput,
  userId: string,
): Promise<string> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("activity_schedules")
    .insert(schedulePayload(input, userId))
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return (data as { id: string }).id;
}

export async function updateActivitySchedule(
  id: string,
  input: ActivityScheduleInput,
): Promise<void> {
  const supabase = await createClient();
  const payload = schedulePayload(input);
  const { error } = await supabase
    .from("activity_schedules")
    .update(payload)
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteActivitySchedule(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("activity_schedules").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function getActivitySchedule(
  id: string,
): Promise<ActivitySchedule | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("activity_schedules")
    .select(SCHEDULE_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not load the activity: ${error.message}`);
  return data ? toSchedule(data as unknown as DbSchedule) : null;
}


export async function listCalendarOccurrences(options: {
  start: string;
  end: string;
  days: string[];
  categoryId?: string;
}): Promise<CalendarOccurrence[]> {
  const supabase = await createClient();
  let schedulesQuery = supabase
    .from("activity_schedules")
    .select(SCHEDULE_COLUMNS)
    .lte("starts_on", options.end)
    .or(`ends_on.is.null,ends_on.gte.${options.start}`);
  if (options.categoryId) {
    schedulesQuery = schedulesQuery.eq("category_id", options.categoryId);
  }
  const { data, error } = await schedulesQuery;
  if (error) throw new Error(`Could not load activities: ${error.message}`);
  const schedules = ((data ?? []) as unknown as DbSchedule[]).map(toSchedule);
  return expandSchedules(schedules, options.days).sort(
    (a, b) => a.sortKey.localeCompare(b.sortKey) || a.title.localeCompare(b.title),
  );
}

export async function listActivityAttendance(
  scheduleId: string,
  occursOn: string,
): Promise<ActivityAttendanceRecord[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("activity_attendance")
    .select(
      "id, schedule_id, occurs_on, child_id, status, children(id, code, first_name, last_name)",
    )
    .eq("schedule_id", scheduleId)
    .eq("occurs_on", occursOn)
    .order("created_at");
  if (error) throw new Error(`Could not load attendance: ${error.message}`);
  return (
    (data ?? []) as unknown as Array<{
      id: string;
      schedule_id: string;
      occurs_on: string;
      child_id: string;
      status: string;
      children: DbChildEmbed | DbChildEmbed[];
    }>
  ).map((row) => {
    const child = firstRelation(row.children);
    return {
      id: row.id,
      scheduleId: row.schedule_id,
      occursOn: row.occurs_on,
      childId: row.child_id,
      childCode: child?.code ?? "",
      childName: child
        ? fullName(child.first_name, child.last_name)
        : "Child",
      status: row.status === "absent" ? "absent" : "attended",
    };
  });
}

export async function setActivityAttendance(input: {
  scheduleId: string;
  occursOn: string;
  childId: string;
  status: "attended" | "absent";
  userId: string;
}): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("activity_attendance").upsert(
    {
      schedule_id: input.scheduleId,
      occurs_on: input.occursOn,
      child_id: input.childId,
      status: input.status,
      recorded_by: input.userId,
    },
    { onConflict: "schedule_id,occurs_on,child_id" },
  );
  if (error) throw new Error(error.message);
}

export async function deleteActivityAttendance(id: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("activity_attendance")
    .delete()
    .eq("id", id)
    .select("child_id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as { child_id: string } | null)?.child_id ?? null;
}

export async function listChildCalendarHistory(
  childId: string,
): Promise<ChildCalendarHistoryItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("activity_attendance")
    .select("id, status, occurs_on, schedule_id, activity_schedules(id, title)")
    .eq("child_id", childId)
    .order("occurs_on", { ascending: false })
    .limit(8);

  if (error) {
    if (missingTable(error.message)) return [];
    throw new Error(`Could not load activity history: ${error.message}`);
  }

  return (
    (data ?? []) as unknown as Array<{
      status: string;
      occurs_on: string;
      schedule_id: string;
      activity_schedules:
        | { id: string; title: string }
        | Array<{ id: string; title: string }>
        | null;
    }>
  ).map((row) => {
    const schedule = firstRelation(row.activity_schedules);
    return {
      id: row.schedule_id,
      title: schedule?.title ?? "Activity",
      date: row.occurs_on,
      status: row.status === "absent" ? "absent" : "attended",
      href: `/calendar/activities/${row.schedule_id}?date=${row.occurs_on}`,
    };
  });
}
