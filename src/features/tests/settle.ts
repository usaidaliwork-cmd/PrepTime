import "server-only";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Close and grade the current student's tests whose time has run out (for
 * example, the tab was closed during a test), so lists show them as finished.
 * Runs at most once per page load; any failure is ignored because the pages
 * still work, and saving after the time limit is refused anyway.
 */
export const settleMyOverdueAttempts = cache(async (): Promise<void> => {
  const supabase = await createSupabaseServerClient();
  await supabase.rpc("expire_my_overdue_attempts");
});
