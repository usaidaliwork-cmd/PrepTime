import { describe, expect, it } from "vitest";
import { hasLatex, parseWeightage, summarise, validateBank, type RawQuestion } from "./questions";

const good = (over: Partial<RawQuestion> = {}): RawQuestion => ({
  id: "MATH-TR-1001",
  topic: "Trigonometry",
  subtopic: "Arc length",
  difficulty: "easy",
  style: "Concept / definition",
  question: "Find $\\sin 30^\\circ$.",
  options: ["$1/2$", "$1$", "$0$", "$2$"],
  answer: "A",
  solution: "Standard value.",
  ...over,
});

describe("validateBank", () => {
  it("accepts a good question and converts the answer letter to an index", () => {
    const { questions, problems } = validateBank([good({ answer: "C" })], "MATH");
    expect(problems).toEqual([]);
    expect(questions[0]).toMatchObject({ external_id: "MATH-TR-1001", correct_option: 2, has_latex: true });
    expect(questions[0].content_hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("rejects bad questions with clear messages and keeps the good ones", () => {
    const { questions, problems } = validateBank(
      [
        good(),
        good({ id: "MATH-TR-1002", options: ["a", "b", "c"] }),
        good({ id: "MATH-TR-1003", options: ["a", "a", "b", "c"] }),
        good({ id: "MATH-TR-1004", answer: "E" as "A" }),
        good({ id: "MATH-TR-1005", question: "  " }),
        good({ id: "MATH-TR-1001" }),
        good({ id: "PHY-KN-1001" }),
        good({ id: "MATH-TR-1006", difficulty: "insane" as "easy" }),
      ],
      "MATH",
    );
    expect(questions.map((q) => q.external_id)).toEqual(["MATH-TR-1001"]);
    const errorsFor = (id: string) => problems.filter((p) => p.id === id && p.level === "error").map((p) => p.message);
    expect(errorsFor("MATH-TR-1002").join()).toMatch(/exactly 4 options/);
    expect(errorsFor("MATH-TR-1003").join()).toMatch(/different/);
    expect(errorsFor("MATH-TR-1004").join()).toMatch(/A, B, C or D/);
    expect(errorsFor("MATH-TR-1005").join()).toMatch(/empty/);
    expect(errorsFor("MATH-TR-1001").join()).toMatch(/duplicate id/);
    expect(errorsFor("PHY-KN-1001").join()).toMatch(/start with MATH-/);
    expect(errorsFor("MATH-TR-1006")).toHaveLength(1);
  });

  it("keeps same stems with different options, but warns about true duplicates", () => {
    const stem = "Choose the correct spelling:";
    const { questions, problems } = validateBank(
      [
        good({ id: "ENG-SP-1001", question: stem, options: ["a", "b", "c", "d"] }),
        good({ id: "ENG-SP-1002", question: stem, options: ["e", "f", "g", "h"] }),
        good({ id: "ENG-SP-1003", question: stem, options: ["d", "c", "b", "a"] }),
      ],
      "ENG",
    );
    expect(questions).toHaveLength(3);
    expect(problems).toEqual([
      { id: "ENG-SP-1003", level: "warning", message: "same question and options as ENG-SP-1001" },
    ]);
  });

  it("warns about broken formulas and HTML, but not about < inside formulas", () => {
    const { problems } = validateBank(
      [
        good({ id: "MATH-TR-1001", question: "Solve $0<e<1$ for e." }),
        good({ id: "MATH-TR-1002", question: "Broken $x^2 formula" }),
        good({ id: "MATH-TR-1003", question: "Bold <b>text</b>" }),
      ],
      "MATH",
    );
    expect(problems.map((p) => p.id)).toEqual(["MATH-TR-1002", "MATH-TR-1003"]);
    expect(problems.every((p) => p.level === "warning")).toBe(true);
  });

  it("gives the same hash for the same content and a different one after an edit", () => {
    const a = validateBank([good()], "MATH").questions[0].content_hash;
    const b = validateBank([good()], "MATH").questions[0].content_hash;
    const c = validateBank([good({ solution: "Changed." })], "MATH").questions[0].content_hash;
    expect(a).toBe(b);
    expect(c).not.toBe(a);
  });

  it("reports a file that is not an array", () => {
    expect(validateBank({}, "MATH").problems[0].message).toMatch(/not a JSON array/);
  });
});

describe("hasLatex", () => {
  it("detects $...$ only", () => {
    expect(hasLatex("plain text")).toBe(false);
    expect(hasLatex("costs 5 dollars")).toBe(false);
    expect(hasLatex("value $x^2$")).toBe(true);
  });
});

describe("parseWeightage", () => {
  it("reads the Mathematics format", () => {
    const w = parseWeightage({ topics: { A: { percent: 30 }, B: { percent: 10 } } });
    expect(w).toEqual({ A: 75, B: 25 });
  });
  it("reads the Physics format", () => {
    expect(parseWeightage({ topic_pct: { A: 50, B: 50 } })).toEqual({ A: 50, B: 50 });
  });
  it("reads the English format (counts)", () => {
    expect(parseWeightage({ allocation_1200: { A: 300, B: 900 } })).toEqual({ A: 25, B: 75 });
  });
  it("returns nothing for an unknown format", () => {
    expect(parseWeightage({ something: 1 })).toEqual({});
  });
});

describe("summarise", () => {
  it("counts by topic and difficulty", () => {
    const { questions } = validateBank(
      [good(), good({ id: "MATH-TR-1002", difficulty: "hard", topic: "Vectors" })],
      "MATH",
    );
    expect(summarise(questions)).toEqual({
      total: 2,
      byTopic: { Trigonometry: 1, Vectors: 1 },
      byDifficulty: { easy: 1, medium: 0, hard: 1 },
    });
  });
});
