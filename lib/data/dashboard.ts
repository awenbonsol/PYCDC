import { expandSchedules, manilaDate, shiftAnchor } from "@/lib/calendar/range";
import { createClient } from "@/lib/supabase/server";
import type {
  ActivitySchedule,
  CategoryColor,
  ChildStatus,
  ProgramTrack,
  Role,
  Sex,
  Weekday,
} from "@/lib/types";
import { CATEGORY_COLORS, WEEKDAYS } from "@/lib/types";
import { fullName } from "@/lib/utils";

export type DashboardProgramStat = ProgramTrack & {
  activeCount: number;
  totalCount: number;
};

export type DashboardUpcomingItem = {
  id: string;
  date: string;
  title: string;
  venue: string | null;
  timeLabel: string;
  categoryName: string;
  categoryColor: CategoryColor;
};

export type DashboardRecentChild = {
  id: string;
  code: string;
  fullName: string;
  program: string;
  status: ChildStatus;
  sex: Sex;
  enrolledAt: string;
  guardianName: string | null;
};

export type DashboardStaffMember = {
  id: string;
  fullName: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
};

export type AdminDashboardData = {
  today: string;
  childrenStats: {
    total: number;
    active: number;
    graduated: number;
    withdrawn: number;
    male: number;
    female: number;
    withHealthRecord: number;
  };
  programStats: DashboardProgramStat[];
  activeTrackCount: number;
  totalTrackCount: number;
  scheduleCount: number;
  upcomingOccurrences: DashboardUpcomingItem[];
  attendanceStats: {
    totalMarked: number;
    attendedCount: number;
    absentCount: number;
    ratePercent: number | null;
  };
  recentChildren: DashboardRecentChild[];
  staffMembers: DashboardStaffMember[];
};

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

function nextSevenDays(startIso: string): string[] {
  const days: string[] = [startIso];
  let current = startIso;
  for (let i = 1; i < 7; i += 1) {
    current = shiftAnchor("day", current, 1);
    days.push(current);
  }
  return days;
}

export async function getAdminDashboardData(
  isAdmin: boolean,
): Promise<AdminDashboardData> {
  const supabase = await createClient();
  const today = manilaDate();
  const upcomingDays = nextSevenDays(today);
  const windowEnd = upcomingDays[upcomingDays.length - 1];

  const [
    childrenRes,
    tracksRes,
    healthRes,
    schedulesRes,
    attendanceRes,
    staffRes,
  ] = await Promise.all([
    supabase
      .from("children")
      .select(
        "id, code, first_name, last_name, sex, program, status, enrolled_at, created_at, families(guardian_name)",
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("program_tracks")
      .select("code, name, description, is_active")
      .order("name"),
    supabase.from("child_health").select("child_id"),
    supabase
      .from("activity_schedules")
      .select(
        "id, title, category_id, description, venue, start_time, end_time, weekdays, starts_on, ends_on, activity_categories(id, name, color)",
      ),
    supabase.from("activity_attendance").select("status"),
    isAdmin
      ? supabase
          .from("staff_profiles")
          .select("id, full_name, role, is_active, created_at")
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (childrenRes.error) {
    throw new Error(`Could not load children metrics: ${childrenRes.error.message}`);
  }
  if (tracksRes.error) {
    throw new Error(`Could not load program tracks: ${tracksRes.error.message}`);
  }

  const childRows = (childrenRes.data ?? []) as unknown as Array<{
    id: string;
    code: string;
    first_name: string;
    last_name: string;
    sex: Sex;
    program: string;
    status: ChildStatus;
    enrolled_at: string;
    created_at: string;
    families: { guardian_name: string } | Array<{ guardian_name: string }> | null;
  }>;

  const trackRows = (tracksRes.data ?? []) as Array<{
    code: string;
    name: string;
    description: string | null;
    is_active: boolean;
  }>;

  let active = 0;
  let graduated = 0;
  let withdrawn = 0;
  let male = 0;
  let female = 0;

  const totalByProgram = new Map<string, number>();
  const activeByProgram = new Map<string, number>();

  for (const child of childRows) {
    if (child.status === "active") active += 1;
    else if (child.status === "graduated") graduated += 1;
    else if (child.status === "withdrawn") withdrawn += 1;

    if (child.sex === "male") male += 1;
    else if (child.sex === "female") female += 1;

    totalByProgram.set(
      child.program,
      (totalByProgram.get(child.program) ?? 0) + 1,
    );
    if (child.status === "active") {
      activeByProgram.set(
        child.program,
        (activeByProgram.get(child.program) ?? 0) + 1,
      );
    }
  }

  const programStats: DashboardProgramStat[] = trackRows.map((track) => ({
    code: track.code,
    name: track.name,
    description: track.description,
    isActive: track.is_active,
    totalCount: totalByProgram.get(track.code) ?? 0,
    activeCount: activeByProgram.get(track.code) ?? 0,
  }));

  const scheduleRows = (schedulesRes.data ?? []) as unknown as Array<{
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
    activity_categories:
      | { id: string; name: string; color: string }
      | Array<{ id: string; name: string; color: string }>
      | null;
  }>;

  const parsedSchedules: ActivitySchedule[] = scheduleRows.map((row) => {
    const category = firstRelation(row.activity_categories);
    return {
      id: row.id,
      title: row.title,
      categoryId: row.category_id,
      categoryName: category?.name ?? "Category",
      categoryColor: asColor(category?.color),
      description: row.description,
      venue: row.venue,
      startTime: row.start_time.slice(0, 5),
      endTime: row.end_time.slice(0, 5),
      weekdays: asWeekdays(row.weekdays ?? []),
      startsOn: row.starts_on,
      endsOn: row.ends_on,
    };
  });

  const activeWindowSchedules = parsedSchedules.filter(
    (s) => s.startsOn <= windowEnd && (!s.endsOn || s.endsOn >= today),
  );

  const upcomingOccurrences = expandSchedules(
    activeWindowSchedules,
    upcomingDays,
  )
    .sort(
      (a, b) =>
        a.sortKey.localeCompare(b.sortKey) || a.title.localeCompare(b.title),
    )
    .slice(0, 6)
    .map((occ) => ({
      id: occ.id,
      date: occ.date,
      title: occ.title,
      venue: occ.venue,
      timeLabel: occ.timeLabel,
      categoryName: occ.categoryName,
      categoryColor: occ.categoryColor,
    }));

  const attendanceRows = (attendanceRes.data ?? []) as Array<{ status: string }>;
  const attendedCount = attendanceRows.filter(
    (r) => r.status === "attended",
  ).length;
  const absentCount = attendanceRows.filter(
    (r) => r.status === "absent",
  ).length;
  const totalMarked = attendanceRows.length;
  const ratePercent =
    totalMarked > 0 ? Math.round((attendedCount / totalMarked) * 100) : null;

  const staffRows = (staffRes.data ?? []) as Array<{
    id: string;
    full_name: string;
    role: Role;
    is_active: boolean;
    created_at: string;
  }>;

  return {
    today,
    childrenStats: {
      total: childRows.length,
      active,
      graduated,
      withdrawn,
      male,
      female,
      withHealthRecord: (healthRes.data ?? []).length,
    },
    programStats,
    activeTrackCount: trackRows.filter((t) => t.is_active).length,
    totalTrackCount: trackRows.length,
    scheduleCount: parsedSchedules.length,
    upcomingOccurrences,
    attendanceStats: {
      totalMarked,
      attendedCount,
      absentCount,
      ratePercent,
    },
    recentChildren: childRows.slice(0, 5).map((child) => {
      const family = firstRelation(child.families);
      return {
        id: child.id,
        code: child.code,
        fullName: fullName(child.first_name, child.last_name),
        program: child.program,
        status: child.status,
        sex: child.sex,
        enrolledAt: child.enrolled_at,
        guardianName: family?.guardian_name ?? null,
      };
    }),
    staffMembers: staffRows.map((member) => ({
      id: member.id,
      fullName: member.full_name,
      role: member.role === "admin" ? "admin" : "staff",
      isActive: member.is_active,
      createdAt: member.created_at,
    })),
  };
}