import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { sampleKeys, sampleQuestions } = await import("./questions");
const { finishSampleAction } = await import("./actions");
const { buildSampleAttempt } = await import("./attempt");
const { scoreSample } = await import("./score");

describe("sample questions", () => {
  it("are ten valid questions in the NET mix", () => {
    expect(sampleQuestions).toHaveLength(10);
    expect(new Set(sampleQuestions.map((q) => q.id)).size).toBe(10);
    for (const q of sampleQuestions) expect(new Set(q.options).size).toBe(4);
    for (const k of sampleKeys) expect(k.solution).not.toBe("");
    const count = (s: string) => sampleQuestions.filter((q) => q.subject === s).length;
    expect([count("Mathematics"), count("Physics"), count("English")]).toEqual([5, 3, 2]);
  });

  it("fill three sections on the exam screen, at the real NET's pace", () => {
    const a = buildSampleAttempt(sampleQuestions, 0);
    expect(a.sections.map((s) => [s.name, s.count])).toEqual([["Mathematics", 5], ["Physics", 3], ["English", 2]]);
    expect(a.questions.map((q) => q.section_index)).toEqual([0, 0, 0, 0, 0, 1, 1, 1, 2, 2]);
    expect(Date.parse(a.ends_at)).toBe(9 * 60_000);
    expect(buildSampleAttempt(sampleQuestions, null).ends_at).toBe("");
  });

  it("carry no answer or solution to the browser", () => {
    for (const q of sampleQuestions) expect(Object.keys(q).sort()).toEqual(["id", "latex", "options", "subject", "text", "topic"]);
  });
});

describe("finishSampleAction", () => {
  it("returns the key only for a complete, valid set of answers", async () => {
    expect(await finishSampleAction(Array(10).fill(null))).toEqual(sampleKeys);
    for (const bad of [undefined, [], Array(9).fill(0), Array(10).fill(4), Array(10).fill("0")]) {
      expect(await finishSampleAction(bad)).toBeNull();
    }
  });
});

describe("scoreSample", () => {
  it("counts right answers per subject; skipped is not right", () => {
    const all = sampleKeys.map((k) => k.correct);
    expect(scoreSample(sampleQuestions, sampleKeys, all)).toEqual({
      correct: 10,
      total: 10,
      subjects: [
        { subject: "Mathematics", correct: 5, total: 5 },
        { subject: "Physics", correct: 3, total: 3 },
        { subject: "English", correct: 2, total: 2 },
      ],
    });
    expect(scoreSample(sampleQuestions, sampleKeys, [null, ...all.slice(1)]).correct).toBe(9);
    expect(scoreSample(sampleQuestions, sampleKeys, Array(10).fill(null)).correct).toBe(0);
  });
});
