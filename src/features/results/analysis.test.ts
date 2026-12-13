import { describe, expect, it } from "vitest";
import { accuracySeries, formatSeconds, strengthsAndWeaknesses, topicStatus, trendOf } from "./analysis";
import type { TopicResult } from "./types";

const topic = (name: string, correct: number, total: number, subtopics: [string, number, number][] = []): TopicResult => ({
  topic_id: name,
  name,
  section_index: 0,
  total,
  correct,
  wrong: total - correct,
  unanswered: 0,
  time_spent_seconds: 0,
  subtopics: subtopics.map(([n, c, t]) => ({ name: n, correct: c, total: t, wrong: t - c, unanswered: 0, time_spent_seconds: 0 })),
});

describe("strengths and weaknesses", () => {
  it("ignores groups with fewer than 3 questions", () => {
    const r = strengthsAndWeaknesses({ topics: [topic("Vectors", 0, 2), topic("Optics", 3, 3)] });
    expect(r.weakest).toEqual([]);
    expect(r.strongest.map((s) => s.name)).toEqual(["Optics"]);
    expect(r.judged).toBe(1);
    expect(strengthsAndWeaknesses({ topics: [topic("Vectors", 0, 2)] }).judged).toBe(0);
  });

  it("ranks topics and subtopics; a weak topic is never also called strong", () => {
    const r = strengthsAndWeaknesses({
      topics: [
        topic("Trigonometry", 4, 10, [["Arc length", 1, 3], ["Identities", 3, 7]]),
        topic("Algebra", 9, 10),
        topic("Calculus", 5, 8),
      ],
    });
    expect(r.weakest.map((w) => `${w.kind}:${w.name}:${w.accuracy}`)).toEqual([
      "subtopic:Arc length:33", "topic:Trigonometry:40", "subtopic:Identities:43",
    ]);
    expect(r.strongest.map((s) => s.name)).toEqual(["Algebra", "Calculus"]); // 90%, 63%
  });

  it("does not call a poor topic a strength just because it is the best", () => {
    const r = strengthsAndWeaknesses({ topics: [topic("A", 1, 5), topic("B", 2, 5)] });
    expect(r.strongest).toEqual([]);
  });
});

describe("topic status", () => {
  it("follows the 80 / 60 rule and needs 5 answered questions", () => {
    expect(topicStatus(4, 4)).toBe("not-enough-data");
    expect(topicStatus(5, 4)).toBe("strong");
    expect(topicStatus(10, 7)).toBe("okay");
    expect(topicStatus(10, 5)).toBe("weak");
  });
});

const h = (day: number, attempted: number, correct: number) => ({
  attempt_id: String(day), at: `2026-01-${String(day).padStart(2, "0")}T10:00:00Z`, attempted, correct,
});

describe("trend", () => {
  it("needs at least two attempts with enough questions", () => {
    expect(trendOf([h(1, 10, 5)])).toBeNull();
    expect(trendOf([h(1, 2, 1), h(2, 2, 2)])).toBeNull();
  });

  it("compares recent attempts with earlier ones (10-point rule), whatever the order", () => {
    expect(trendOf([h(2, 10, 8), h(1, 10, 5)])).toBe("improving");
    expect(trendOf([h(1, 10, 8), h(2, 10, 5)])).toBe("worse");
    expect(trendOf([h(1, 10, 6), h(2, 10, 6), h(3, 10, 7), h(4, 10, 6)])).toBe("steady");
  });

  it("gives the accuracy series oldest first, skipping attempts with nothing answered", () => {
    expect(accuracySeries([h(3, 4, 4), h(1, 4, 2), h(2, 0, 0)])).toEqual([50, 100]);
  });
});

describe("formatSeconds", () => {
  it("writes durations simply", () => {
    expect(formatSeconds(42)).toBe("42 s");
    expect(formatSeconds(125)).toBe("2 min 5 s");
    expect(formatSeconds(10800)).toBe("3 h 0 min");
  });
});
