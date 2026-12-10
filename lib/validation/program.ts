import { z } from "zod";

export const programTrackSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(60, "Name is too long"),
  description: z
    .string()
    .trim()
    .max(280, "Description is too long"),
});
