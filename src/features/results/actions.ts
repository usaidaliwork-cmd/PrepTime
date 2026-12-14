"use server";

import { redirect } from "next/navigation";
import { z } from "@/lib/zod";
import { requireUser } from "@/features/auth/session";
import { engineErrorMessage } from "@/features/tests/errors";
import { allowMe } from "@/lib/rateLimit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const focusSchema = z.object({
  topicId: z.uuid(),
  subtopic: z.string().max(200).default(""),
  count: z.coerce.number().int().min(10).max(20).default(15),
});

export type FocusState = { message?: string };

/** "Practice this topic": 15 questions (10 for Today’s practice), favouring ones not seen or got wrong before. */
export async function startFocusPracticeAction(_prev: FocusState, formData: FormData): Promise<FocusState> {
  await requireUser("/progress");
  const parsed = focusSchema.safeParse({
    topicId: formData.get("topicId"),
    subtopic: formData.get("subtopic") ?? "",
    count: formData.get("count") ?? undefined,
  });
  if (!parsed.success) return { message: "This topic is not available." };

  if (!(await allowMe("start"))) return { message: "You have started a lot of tests in a short time. Please wait a few minutes and try again." };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("start_focus_practice", {
    p_topic_id: parsed.data.topicId,
    p_subtopic: parsed.data.subtopic || null,
    p_count: parsed.data.count,
  });
  if (error || typeof data !== "string") return { message: engineErrorMessage(error?.message) };
  redirect(`/tests/attempt/${data}`);
}
