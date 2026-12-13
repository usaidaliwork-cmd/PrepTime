import type { Metadata } from "next";
import { Suspense } from "react";
import { Card } from "@/components/ui/Card";
import { SettingForm } from "@/features/admin/components/SettingForm";
import { listSettings } from "@/features/admin/queries";
import { requireAdmin } from "@/features/auth/session";
import { formatDateTime } from "@/features/results/format";

export const metadata: Metadata = { title: "Settings" };

/** Plain descriptions of the known settings. New settings are added by migration. */
const ABOUT: Record<string, string> = {
  leaderboard_enabled: "Feature flag: show a leaderboard (not built yet).",
  payments_enabled: "Feature flag: payments (not built yet; keep off).",
  signups_enabled: "Off closes the sign-up form. To stop every new account (including Google), also turn off sign-ups in Supabase → Authentication → Sign In / Providers.",
  answer_save_grace_seconds: "Seconds after the timer ends during which a last answer is still accepted (slow networks).",
  percentile_min_attempts: "How many students must take a test before the result page shows a ranking.",
  recent_question_window_days: "Questions a student saw within this many days are picked last for their next tests.",
};

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-card bg-line" />}>
      <Settings />
    </Suspense>
  );
}

async function Settings() {
  await requireAdmin();
  const settings = await listSettings();
  return (
    <>
      <h1 className="text-2xl font-bold">Settings and feature flags</h1>
      <p className="mt-1 text-muted">Every change is recorded in the admin log on the Overview page.</p>
      <Card className="mt-4 divide-y divide-line p-0">
        {settings.map((s) => (
          <div key={s.key} className="grid gap-2 px-5 py-4 md:grid-cols-[1fr_auto] md:items-center" data-testid="setting-row">
            <div>
              <p className="font-mono text-sm font-semibold">{s.key}</p>
              <p className="text-sm text-muted">{ABOUT[s.key] ?? ""}</p>
              <p className="text-xs text-subtle">
                {s.is_public ? "Visible to everyone" : "Server only"} · changed {formatDateTime(s.updated_at)}
              </p>
            </div>
            <SettingForm settingKey={s.key} value={s.value} />
          </div>
        ))}
      </Card>
    </>
  );
}
