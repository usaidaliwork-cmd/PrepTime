/** Picks the topic for "Today's practice". Pure, so it is easy to test. */

export const TODAY_PRACTICE_COUNT = 10;

export type CatalogueTopic = { id: string; name: string; subject: string; weight: number; sortOrder: number };
export type TopicRecord = { topicId: string; attempted: number; accuracy: number; weak: boolean };

export type TodayPick = { topicId: string; topic: string; subject: string; reason: "weak" | "new" | "lowest" };

export function pickTodayTopic(catalogue: CatalogueTopic[], records: TopicRecord[]): TodayPick | null {
  const byId = new Map(catalogue.map((t) => [t.id, t]));
  const known = records.filter((r) => byId.has(r.topicId));
  const asPick = (id: string, reason: TodayPick["reason"]): TodayPick => {
    const t = byId.get(id)!;
    return { topicId: id, topic: t.name, subject: t.subject, reason };
  };

  // 1. the weakest topic
  const weak = known.filter((r) => r.weak).sort((a, b) => a.accuracy - b.accuracy || b.attempted - a.attempted);
  if (weak.length > 0) return asPick(weak[0].topicId, "weak");

  // 2. the most important topic not practised yet (biggest share of the paper)
  const tried = new Set(known.map((r) => r.topicId));
  const untried = catalogue
    .filter((t) => !tried.has(t.id))
    .sort((a, b) => b.weight - a.weight || a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  if (untried.length > 0) return asPick(untried[0].id, "new");

  // 3. everything tried and nothing weak: the lowest accuracy
  const lowest = [...known].sort((a, b) => a.accuracy - b.accuracy);
  return lowest.length > 0 ? asPick(lowest[0].topicId, "lowest") : null;
}
