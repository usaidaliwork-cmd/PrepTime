/**
 * Server-side checks for admin forms (the database checks again).
 * Pure Zod, shared by the actions and the unit tests.
 */
import { z } from "@/lib/zod";

export const DIFFICULTIES = ["easy", "medium", "hard"] as const;
export const TEMPLATE_TYPES = ["full_mock", "subject", "topic", "custom"] as const;

export const questionFormSchema = z.object({
  externalId: z
    .string()
    .trim()
    .toUpperCase()
    .max(40)
    .regex(/^([A-Z0-9]+(-[A-Z0-9]+)+)?$/, "ID must look like PHY-OP-1001 (or leave it empty)"),
  subjectId: z.uuid("Choose a subject"),
  topicId: z.uuid("Choose a topic"),
  subtopic: z.string().trim().max(200),
  difficulty: z.enum(DIFFICULTIES, "Choose a difficulty"),
  style: z.string().trim().max(100),
  questionText: z.string().trim().min(1, "Write the question").max(5000),
  options: z
    .array(z.string().trim().min(1, "Every option needs text").max(1000))
    .length(4)
    .refine((o) => new Set(o).size === 4, "The four options must all be different"),
  correctOption: z.coerce.number().int().min(0, "Choose the correct option").max(3),
  solution: z.string().trim().max(5000),
});
export type QuestionForm = z.infer<typeof questionFormSchema>;

const share = z.number().min(0).max(100);

export const sectionSchema = z.object({
  subject: z.string().regex(/^[a-z0-9-]+$/, "Choose a subject"),
  count: z.number().int().min(1, "At least 1 question").max(300, "At most 300 questions"),
  /** null = every topic of the subject */
  topics: z.array(z.string().min(1)).min(1).nullable(),
  /** null = the topics' default weights */
  topic_distribution: z.record(z.string().min(1), share).nullable(),
  /** shares of easy/medium/hard; any scale, they are normalised when picking */
  difficulty_mix: z
    .object({ easy: share, medium: share, hard: share })
    .refine((m) => m.easy + m.medium + m.hard > 0, "The difficulty mix cannot be all zero"),
});

export const templateSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes, e.g. physics-test")
      .max(80),
    code: z.string().trim().min(1, "Give a short code, e.g. PHY-02").max(20),
    name: z.string().trim().min(1, "Give the test a name").max(120),
    description: z.string().trim().max(1000),
    type: z.enum(TEMPLATE_TYPES),
    duration_minutes: z.number().int().min(1, "At least 1 minute").max(600, "At most 600 minutes"),
    sections: z.array(sectionSchema).min(1, "Add at least one section").max(10),
    marking_scheme: z.object({
      correct: z.number().min(0).max(100),
      wrong: z.number().min(-100, "Too low").max(0, "Marks for a wrong answer must be 0 or negative"),
      unanswered: z.number().min(-100).max(100),
    }),
    is_published: z.boolean(),
    is_free: z.boolean(),
    required_product: z.string().nullable(),
    sort_order: z.number().int().min(0).max(10000),
  })
  .refine((t) => t.is_free || Boolean(t.required_product), {
    message: "A paid test needs a product",
    path: ["required_product"],
  })
  .refine((t) => t.sections.every((s) => !s.topic_distribution || Object.values(s.topic_distribution).some((v) => v > 0)), {
    message: "A topic distribution needs at least one topic above 0",
    path: ["sections"],
  });
export type TemplateInput = z.infer<typeof templateSchema>;

/** Total questions of a template. */
export function totalQuestions(t: Pick<TemplateInput, "sections">): number {
  return t.sections.reduce((n, s) => n + s.count, 0);
}

/**
 * Parse a setting value typed in the settings form, keeping the stored type:
 * a number stays a number, true/false stays a boolean.
 */
export function parseSettingValue(current: unknown, raw: string): { ok: true; value: unknown } | { ok: false; message: string } {
  if (typeof current === "boolean") {
    if (raw !== "true" && raw !== "false") return { ok: false, message: "Choose on or off." };
    return { ok: true, value: raw === "true" };
  }
  if (typeof current === "number") {
    const n = Number(raw);
    if (raw.trim() === "" || !Number.isFinite(n) || n < 0 || n > 1_000_000) return { ok: false, message: "Enter a number from 0 to 1,000,000." };
    return { ok: true, value: n };
  }
  if (typeof current === "string") {
    if (raw.length > 1000) return { ok: false, message: "Too long." };
    return { ok: true, value: raw };
  }
  return { ok: false, message: "This setting can only be changed with SQL." };
}
