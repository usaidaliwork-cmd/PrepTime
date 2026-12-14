"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/features/auth/session";
import { allowMe } from "@/lib/rateLimit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { validNetDate } from "./countdown";
import { dayKey } from "./days";

export type NetDateState = { ok?: boolean; message?: string };

/** Saves (or clears) the student's NET date. Kept in their own account details. */
export async function setNetDateAction(_prev: NetDateState, formData: FormData): Promise<NetDateState> {
  await requireUser("/dashboard");
  const clear = formData.get("clear") === "1";
  const raw = formData.get("netDate");
  const today = dayKey(new Date());
  if (!clear && !validNetDate(raw, today)) return { message: "Choose a date between today and two years from now." };

  if (!(await allowMe("account"))) return { message: "Too many changes. Please wait a few minutes and try again." };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ data: { net_date: clear ? null : raw } });
  if (error) return { message: "Could not save the date. Please try again." };
  revalidatePath("/dashboard");
  return { ok: true };
}
