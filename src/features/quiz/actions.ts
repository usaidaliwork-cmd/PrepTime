"use server";

import { z } from "@/lib/zod";
import { quizKeys } from "./questions";
import type { QuizKey } from "./types";

const input = z.object({ index: z.number().int().min(0).max(quizKeys.length - 1), choice: z.number().int().min(0).max(3) });

/** The answer to one home-page quiz question, once an option is picked. Public: needs no account and saves nothing. */
export async function checkQuizAnswerAction(index: unknown, choice: unknown): Promise<QuizKey | null> {
  const parsed = input.safeParse({ index, choice });
  return parsed.success ? quizKeys[parsed.data.index] : null;
}
