import { z } from "zod";

import { CATEGORY_COLORS, WEEKDAYS } from "@/lib/types";

const weekdayValues = WEEKDAYS.map((day) => day.value) as [
  (typeof WEEKDAYS)[number]["value"],
  ...(typeof WEEKDAYS)[number]["value"][],
];

const colorValues = CATEGORY_COLORS.map((color) => color.value) as [
  (typeof CATEGORY_COLORS)[number]["value"],
  ...(typeof CATEGORY_COLORS)[number]["value"][],
];

const timeField = z
  .string()
  .regex(/^\d{2}:\d{2}$/, "Enter a time");

const dateField = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a date");

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(40, "Name is too long"),
  color: z.enum(colorValues),
});

export const activityScheduleSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, "Title must be at least 2 characters")
      .max(80, "Title is too long"),
    categoryId: z.string().uuid("Choose a category"),
    description: z.string().trim().max(500, "Description is too long"),
    venue: z.string().trim().max(120, "Venue is too long"),
    startTime: timeField,
    endTime: timeField,
    weekdays: z.array(z.enum(weekdayValues)).min(1, "Pick at least one day"),
    startsOn: dateField,
    endsOn: z.union([dateField, z.literal("")]),
  })
  .refine((value) => value.endTime > value.startTime, {
    message: "End time must be after the start time",
    path: ["endTime"],
  })
  .refine((value) => value.endsOn === "" || value.endsOn >= value.startsOn, {
    message: "The last date must be on or after the first date",
    path: ["endsOn"],
  });

export type ActivityScheduleInput = z.infer<typeof activityScheduleSchema>;
