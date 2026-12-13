"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/features/auth/session";
import { allowMe } from "@/lib/rateLimit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { engineErrorMessage } from "./errors";
import { practiceSchema, uuidSchema } from "./schemas";

/*
 * Starting tests. The database function picks the questions, sets the end
 * time and checks access; these actions only validate input and redirect.
 * Saving answers and submitting use the API routes in app/api/attempts
 * (they must keep working while the tab is closing, which needs fetch keepalive).
 */

export type StartState = { message?: string };

export async function startTestAction(_prev: StartState, formData: FormData): Promise<StartState> {
  await requireUser("/tests");
  const parsed = uuidSchema.safeParse(formData.get("templateId"));
  if (!parsed.success) return { message: "This test is not available." };

  if (!(await allowMe("start"))) return { message: "You have started a lot of tests in a short time. Please wait a few minutes and try again." };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("start_attempt", { p_template_id: parsed.data });
  if (error || typeof data !== "string") return { message: engineErrorMessage(error?.message) };
  redirect(`/tests/attempt/${data}`);
}

export type PracticeState = {
  message?: string;
  fieldErrors?: Partial<Record<"subjectId" | "topicIds" | "count" | "difficulty", string>>;
};

export async function startPracticeAction(_prev: PracticeState, formData: FormData): Promise<PracticeState> {
  await requireUser("/tests");
  const parsed = practiceSchema.safeParse({
    subjectId: formData.get("subjectId"),
    topicIds: formData.getAll("topicIds"),
    count: formData.get("count"),
    difficulty: formData.get("difficulty"),
  });
  if (!parsed.success) {
    const fieldErrors: PracticeState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof NonNullable<PracticeState["fieldErrors"]>;
      fieldErrors[key] ??= issue.message;
    }
    return { fieldErrors };
  }

  if (!(await allowMe("start"))) return { message: "You have started a lot of tests in a short time. Please wait a few minutes and try again." };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("start_practice", {
    p_subject_id: parsed.data.subjectId,
    p_topic_ids: parsed.data.topicIds.length > 0 ? parsed.data.topicIds : null,
    p_count: parsed.data.count,
    p_difficulty: parsed.data.difficulty,
  });
  if (error || typeof data !== "string") return { message: engineErrorMessage(error?.message) };
  redirect(`/tests/attempt/${data}`);
}
