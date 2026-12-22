import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { buttonClasses } from "@/components/ui/Button";
import { PracticeTopicButton } from "@/features/results/components/PracticeTopicButton";
import { MAX_NET_DAYS_AHEAD, type Countdown } from "../countdown";
import { addDays, longDate } from "../days";
import { DAILY_GOAL, type DayState, type Streak } from "../streak";
import { TODAY_PRACTICE_COUNT, type TodayPick } from "../today";
import { NetDateForm } from "./NetDateForm";

// ---------- Countdown to the NET ----------

export function CountdownCard({ countdown, today }: { countdown: Countdown; today: string }) {
  const max = addDays(today, MAX_NET_DAYS_AHEAD);
  if (countdown.kind === "unset" || countdown.kind === "passed") {
    return (
      <Card>
        <h2 className="text-lg font-semibold">{countdown.kind === "unset" ? "When is your NET?" : "Your NET date has passed"}</h2>
        <p className="mt-1 text-sm text-muted">
          {countdown.kind === "unset"
            ? "Set your test date and we will count down the days with you."
            : "Taking it again? Set your next test date."}
        </p>
        <NetDateForm min={today} max={max} />
      </Card>
    );
  }
  if (countdown.kind === "today") {
    return (
      <Card tone="brand">
        <h2 className="text-xl font-bold">Your NET is today</h2>
        <p className="mt-1 text-brand-100">Best of luck! Read every question carefully and keep an eye on the clock.</p>
      </Card>
    );
  }
  const { daysLeft, netDate } = countdown;
  const weeks = Math.floor(daysLeft / 7);
  return (
    <Card>
      <h2 className="text-sm font-semibold text-muted">Countdown to your NET</h2>
      <p className="mt-1 flex items-baseline gap-2">
        <span className="text-5xl font-bold tracking-tight text-brand-700 tabular-nums">{daysLeft}</span>
        <span className="font-semibold">{daysLeft === 1 ? "day to go" : "days to go"}</span>
      </p>
      <p className="mt-1 text-sm text-muted">
        {longDate(netDate)}
        {daysLeft <= 14 ? " · Final stretch: a full mock every few days." : weeks >= 2 ? ` · about ${weeks} weeks of practice left` : ""}
      </p>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer font-semibold text-brand-700 hover:underline">Change date</summary>
        <NetDateForm min={today} max={max} current={netDate} canClear />
      </details>
    </Card>
  );
}

// ---------- Today's practice ----------

const REASON: Record<TodayPick["reason"], string> = {
  weak: "Your weakest topic right now.",
  new: "A big topic you have not tried yet.",
  lowest: "Your lowest-scoring topic.",
};

export function TodayCard({ pick, streak }: { pick: TodayPick | null; streak: Streak }) {
  const progress = Math.min(streak.todayCount, DAILY_GOAL);
  return (
    <Card className="flex gap-5 sm:items-center sm:gap-8 sm:p-7">
      <div className="hidden sm:block">
        <ScoreRing value={(progress / DAILY_GOAL) * 100} size={136} stroke={13}>
          {streak.doneToday ? (
            <Icon name="check" className="mx-auto size-12 text-brand-700" />
          ) : (
            <p aria-hidden className="text-sm leading-tight text-muted">
              <span className="block text-4xl font-bold tracking-tight text-ink tabular-nums">{DAILY_GOAL - progress}</span>to go
            </p>
          )}
        </ScoreRing>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-semibold text-brand-700">Today&apos;s practice</h2>
          <span className="text-sm font-semibold text-muted tabular-nums">
            {progress}/{DAILY_GOAL} today
          </span>
        </div>
        <span className="mt-2 block h-2 overflow-hidden rounded-full bg-line sm:hidden" aria-hidden>
          <span className="block h-full rounded-full bg-brand-600" style={{ width: `${(progress / DAILY_GOAL) * 100}%` }} />
        </span>

        {pick ? (
          <>
            <p className="mt-2 text-2xl leading-tight font-bold tracking-tight text-balance">{pick.topic}</p>
            <p className="mt-1.5 text-muted">
              {pick.subject}. {TODAY_PRACTICE_COUNT} questions, about {Math.ceil((TODAY_PRACTICE_COUNT * 54) / 60)} minutes. {REASON[pick.reason]}
            </p>
            {streak.doneToday ? <DoneLine count={streak.todayCount} /> : null}
            <div className="mt-5">
              <PracticeTopicButton
                topicId={pick.topicId}
                count={TODAY_PRACTICE_COUNT}
                label={streak.doneToday ? "Practise 10 more" : "Start today's 10 questions"}
                className={buttonClasses(streak.doneToday ? "secondary" : "primary", "lg", "w-full sm:w-auto disabled:opacity-60")}
              />
            </div>
          </>
        ) : (
          <>
            {streak.doneToday ? <DoneLine count={streak.todayCount} /> : null}
            <Link href="/tests" className={buttonClasses("primary", "lg", "mt-4")}>
              Choose a test
            </Link>
          </>
        )}
      </div>
    </Card>
  );
}

function DoneLine({ count }: { count: number }) {
  return (
    <p className="mt-3 text-sm">
      <strong>Done for today.</strong> You answered {count} questions. Extra practice always helps.
    </p>
  );
}

// ---------- Streak ----------

const DAY_STYLE: Record<DayState, string> = {
  done: "bg-brand-600 text-white",
  rest: "border-2 border-dashed border-accent-500 text-warning",
  missed: "bg-line text-muted",
  today: "border-2 border-brand-600 text-brand-800",
};

const DAY_TEXT: Record<DayState, string> = {
  done: "practised",
  rest: "rest day",
  missed: "missed",
  today: "today, not done yet",
};

export function StreakCard({ streak }: { streak: Streak }) {
  const { current, doneToday, todayCount, restUsedRecently } = streak;
  const left = Math.max(0, DAILY_GOAL - todayCount);
  let message: string;
  if (doneToday) message = "Today counts. Come back tomorrow to keep it going.";
  else if (current > 0)
    message = `Answer ${left} more question${left === 1 ? "" : "s"} today to keep your streak.${restUsedRecently ? " Your rest day this week is used." : ""}`;
  else message = `Answer ${DAILY_GOAL} questions today to start a streak.`;

  return (
    <Card>
      <div className="flex items-center gap-3">
        <FlameIcon active={current > 0} />
        <p>
          <span className="text-4xl font-bold tracking-tight tabular-nums">{current}</span>{" "}
          <span className="font-semibold">day streak</span>
        </p>
      </div>
      <p className="mt-1 text-sm text-muted">{message}</p>

      <ol className="mt-4 grid grid-cols-7 gap-1 text-center" aria-label="The last 7 days">
        {streak.week.map((d) => {
          const state = d.state === "today" && doneToday ? "done" : d.state;
          return (
            <li key={d.key} className="flex flex-col items-center gap-1">
              <span
                className={`flex size-8 items-center justify-center rounded-full text-xs font-semibold ${DAY_STYLE[state]}`}
                aria-label={`${d.label}: ${DAY_TEXT[state]}${d.count ? `, ${d.count} questions` : ""}`}
                title={`${d.count} questions`}
              >
                {state === "done" ? <CheckIcon /> : state === "rest" ? "z" : ""}
              </span>
              <span className={`text-xs ${d.key === streak.week[6].key ? "font-semibold text-ink" : "text-muted"}`}>{d.label}</span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-muted">
        A day counts when you answer {DAILY_GOAL} questions. Missing one day a week is fine: it becomes a rest day.
      </p>
    </Card>
  );
}

function FlameIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`size-9 ${active ? "text-accent-500" : "text-subtle"}`} aria-hidden fill="currentColor">
      <path d="M12 2c.6 3.2-1 5.1-2.6 6.9C7.9 10.6 6.5 12.2 6.5 15a5.5 5.5 0 0 0 11 0c0-2-.8-3.6-1.8-4.9-.3 1.3-1 2.3-2 2.8.4-3.9-.6-8.2-1.7-10.9Z" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-4" aria-hidden fill="none" stroke="currentColor" strokeWidth={3}>
      <path d="m5 10.5 3.2 3L15 6.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
