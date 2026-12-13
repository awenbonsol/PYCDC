"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getStaffUser } from "@/lib/auth";
import {
  createActivityCategory,
  createActivitySchedule,
  deleteActivityAttendance,
  deleteActivityCategory,
  deleteActivitySchedule,
  setActivityAttendance,
  updateActivityCategory,
  updateActivitySchedule,
} from "@/lib/data/calendar";
import { WEEKDAYS } from "@/lib/types";
import { activityScheduleSchema, categorySchema } from "@/lib/validation/calendar";

export type CalendarActionState = { error?: string; ok?: boolean };

function friendly(error: unknown, fallback: string) {
  const message = error instanceof Error ? error.message : fallback;
  if (/foreign key/i.test(message)) {
    return "This category is still used by an activity. Deactivate it instead of deleting it.";
  }
  if (/duplicate key|unique constraint|already exists/i.test(message)) {
    return "That name is already in use.";
  }
  return message || fallback;
}

async function requireStaff(): Promise<
  { error: string } | { userId: string; role: "admin" | "staff" }
> {
  const user = await getStaffUser();
  if (!user) return { error: "Your session has expired. Please sign in again." };
  if (!user.hasStaffProfile) {
    return { error: "Your account isn’t linked to a staff profile yet." };
  }
  return { userId: user.id, role: user.role };
}

function revalidateCalendar(childId?: string | null) {
  revalidatePath("/calendar", "layout");
  if (childId) revalidatePath(`/children/${childId}`);
  else revalidatePath("/children", "layout");
}

function scheduleInput(formData: FormData) {
  const weekdays = WEEKDAYS.map((day) => day.value).filter((day) =>
    formData.getAll("weekdays").includes(day),
  );
  return {
    title: String(formData.get("title") ?? ""),
    categoryId: String(formData.get("category_id") ?? ""),
    description: String(formData.get("description") ?? ""),
    venue: String(formData.get("venue") ?? ""),
    startTime: String(formData.get("start_time") ?? ""),
    endTime: String(formData.get("end_time") ?? ""),
    weekdays,
    startsOn: String(formData.get("starts_on") ?? ""),
    endsOn: String(formData.get("ends_on") ?? ""),
  };
}

export async function createCategoryAction(
  _state: CalendarActionState,
  formData: FormData,
): Promise<CalendarActionState> {
  const auth = await requireStaff();
  if ("error" in auth) return { error: auth.error };

  const parsed = categorySchema.safeParse({
    name: String(formData.get("name") ?? ""),
    color: String(formData.get("color") ?? "brand"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the fields." };
  }

  try {
    await createActivityCategory(parsed.data);
  } catch (error) {
    return { error: friendly(error, "Could not add the category.") };
  }

  revalidateCalendar();
  return { ok: true };
}

export async function updateCategoryAction(
  _state: CalendarActionState,
  formData: FormData,
): Promise<CalendarActionState> {
  const auth = await requireStaff();
  if ("error" in auth) return { error: auth.error };

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing category." };

  const parsed = categorySchema.safeParse({
    name: String(formData.get("name") ?? ""),
    color: String(formData.get("color") ?? "brand"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the fields." };
  }

  try {
    await updateActivityCategory(id, {
      ...parsed.data,
      isActive: formData.get("is_active") === "on",
    });
  } catch (error) {
    return { error: friendly(error, "Could not update the category.") };
  }

  revalidateCalendar();
  return { ok: true };
}

export async function deleteCategoryAction(
  _state: CalendarActionState,
  formData: FormData,
): Promise<CalendarActionState> {
  const auth = await requireStaff();
  if ("error" in auth) return { error: auth.error };
  if (auth.role !== "admin") {
    return { error: "Only admins can delete categories." };
  }

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing category." };

  try {
    await deleteActivityCategory(id);
  } catch (error) {
    return { error: friendly(error, "Could not delete the category.") };
  }

  revalidateCalendar();
  return { ok: true };
}

export async function createScheduleAction(
  _state: CalendarActionState,
  formData: FormData,
): Promise<CalendarActionState> {
  const auth = await requireStaff();
  if ("error" in auth) return { error: auth.error };

  const parsed = activityScheduleSchema.safeParse(scheduleInput(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the fields." };
  }

  let id = "";
  try {
    id = await createActivitySchedule(parsed.data, auth.userId);
  } catch (error) {
    return { error: friendly(error, "Could not save the activity.") };
  }

  revalidateCalendar();
  redirect(`/calendar/activities/${id}`);
}

export async function updateScheduleAction(
  _state: CalendarActionState,
  formData: FormData,
): Promise<CalendarActionState> {
  const auth = await requireStaff();
  if ("error" in auth) return { error: auth.error };

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing activity." };

  const parsed = activityScheduleSchema.safeParse(scheduleInput(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the fields." };
  }

  try {
    await updateActivitySchedule(id, parsed.data);
  } catch (error) {
    return { error: friendly(error, "Could not update the activity.") };
  }

  revalidateCalendar();
  return { ok: true };
}

export async function deleteScheduleAction(
  _state: CalendarActionState,
  formData: FormData,
): Promise<CalendarActionState> {
  const auth = await requireStaff();
  if ("error" in auth) return { error: auth.error };
  if (auth.role !== "admin") {
    return { error: "Only admins can delete activities." };
  }

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing activity." };

  try {
    await deleteActivitySchedule(id);
  } catch (error) {
    return { error: friendly(error, "Could not delete the activity.") };
  }

  revalidateCalendar();
  redirect("/calendar");
}

export async function setAttendanceAction(
  _state: CalendarActionState,
  formData: FormData,
): Promise<CalendarActionState> {
  const auth = await requireStaff();
  if ("error" in auth) return { error: auth.error };

  const scheduleId = String(formData.get("schedule_id") ?? "");
  const occursOn = String(formData.get("occurs_on") ?? "");
  const childId = String(formData.get("child_id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!scheduleId || !occursOn || !childId) {
    return { error: "Missing attendance details." };
  }
  if (status !== "attended" && status !== "absent") {
    return { error: "Choose attended or absent." };
  }

  try {
    await setActivityAttendance({
      scheduleId,
      occursOn,
      childId,
      status,
      userId: auth.userId,
    });
  } catch (error) {
    return { error: friendly(error, "Could not save attendance.") };
  }

  revalidateCalendar(childId);
  return { ok: true };
}

export async function deleteAttendanceAction(
  _state: CalendarActionState,
  formData: FormData,
): Promise<CalendarActionState> {
  const auth = await requireStaff();
  if ("error" in auth) return { error: auth.error };
  if (auth.role !== "admin") {
    return { error: "Only admins can clear an attendance mark." };
  }

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing attendance record." };

  try {
    const childId = await deleteActivityAttendance(id);
    revalidateCalendar(childId);
  } catch (error) {
    return { error: friendly(error, "Could not clear attendance.") };
  }

  return { ok: true };
}
