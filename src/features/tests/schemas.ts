import { z } from "@/lib/zod";

/** Server-side input checks for the test engine (the database checks again). */

export const uuidSchema = z.uuid();

export const saveItemSchema = z.object({
  position: z.number().int().min(0).max(999),
  selected: z.number().int().min(0).max(3).nullable(),
  marked: z.boolean(),
  time: z.number().int().min(0).max(36_000),
});

export const saveRequestSchema = z.object({
  items: z.array(saveItemSchema).min(1).max(400),
});

export const DIFFICULTIES = ["mixed", "easy", "medium", "hard"] as const;

export const practiceSchema = z.object({
  subjectId: z.uuid({ error: "Choose a subject." }),
  topicIds: z.array(z.uuid()).max(100).default([]),
  count: z.coerce.number({ error: "Choose how many questions." }).int().min(5, "At least 5 questions.").max(50, "At most 50 questions."),
  difficulty: z.enum(DIFFICULTIES, { error: "Choose a difficulty." }),
});
