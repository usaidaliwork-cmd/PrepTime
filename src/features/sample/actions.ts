"use server";

import { z } from "@/lib/zod";
import { sampleKeys } from "./questions";
import type { SampleKey } from "./types";

const answersSchema = z.array(z.number().int().min(0).max(3).nullable()).length(sampleKeys.length);

/**
 * Hands over the answer key once the visitor's answers are in. Public on purpose:
 * it needs no account, saves nothing and only knows the ten sample questions.
 */
export async function finishSampleAction(answers: unknown): Promise<SampleKey[] | null> {
  return answersSchema.safeParse(answers).success ? sampleKeys : null;
}
