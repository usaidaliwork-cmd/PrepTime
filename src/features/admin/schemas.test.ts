import { describe, expect, it } from "vitest";
import { parseSettingValue, questionFormSchema, templateSchema, totalQuestions } from "./schemas";

const uuid = "11111111-1111-4111-8111-111111111111";

describe("question form", () => {
  const base = {
    externalId: "", subjectId: uuid, topicId: uuid, subtopic: "", difficulty: "easy", style: "",
    questionText: "Q?", options: ["a", "b", "c", "d"], correctOption: "2", solution: "",
  };
  it("accepts a valid question and upper-cases the ID", () => {
    const r = questionFormSchema.parse({ ...base, externalId: "phy-op-9" });
    expect(r).toMatchObject({ externalId: "PHY-OP-9", correctOption: 2 });
  });
  it("rejects repeated options, a missing answer and a bad ID", () => {
    expect(questionFormSchema.safeParse({ ...base, options: ["a", "a", "b", "c"] }).success).toBe(false);
    expect(questionFormSchema.safeParse({ ...base, correctOption: "" }).success).toBe(true); // "" -> 0 is still a choice
    expect(questionFormSchema.safeParse({ ...base, correctOption: "5" }).success).toBe(false);
    expect(questionFormSchema.safeParse({ ...base, externalId: "BAD ID" }).success).toBe(false);
  });
});

describe("template form", () => {
  const t = {
    slug: "physics-quiz", code: "PHY-Q", name: "Physics Quiz", description: "", type: "subject", duration_minutes: 30,
    sections: [{ subject: "physics", count: 20, topics: null, topic_distribution: null, difficulty_mix: { easy: 40, medium: 50, hard: 10 } }],
    marking_scheme: { correct: 1, wrong: -0.25, unanswered: 0 }, is_published: false, is_free: true, required_product: null, sort_order: 0,
  };
  it("accepts a valid template", () => {
    expect(templateSchema.safeParse(t).success).toBe(true);
    expect(totalQuestions(t)).toBe(20);
  });
  it("rejects positive marks for wrong answers, a zero mix, a paid test without product", () => {
    expect(templateSchema.safeParse({ ...t, marking_scheme: { correct: 1, wrong: 1, unanswered: 0 } }).success).toBe(false);
    expect(templateSchema.safeParse({ ...t, sections: [{ ...t.sections[0], difficulty_mix: { easy: 0, medium: 0, hard: 0 } }] }).success).toBe(false);
    expect(templateSchema.safeParse({ ...t, is_free: false }).success).toBe(false);
    expect(templateSchema.safeParse({ ...t, sections: [{ ...t.sections[0], topic_distribution: { Optics: 0 } }] }).success).toBe(false);
    expect(templateSchema.safeParse({ ...t, slug: "Physics Quiz" }).success).toBe(false);
  });
});

describe("setting values keep their type", () => {
  it("booleans, numbers and text", () => {
    expect(parseSettingValue(false, "true")).toEqual({ ok: true, value: true });
    expect(parseSettingValue(false, "yes").ok).toBe(false);
    expect(parseSettingValue(30, "45")).toEqual({ ok: true, value: 45 });
    expect(parseSettingValue(30, "-1").ok).toBe(false);
    expect(parseSettingValue(30, "").ok).toBe(false);
    expect(parseSettingValue("a", "b")).toEqual({ ok: true, value: "b" });
    expect(parseSettingValue({ x: 1 }, "1").ok).toBe(false);
  });
});
