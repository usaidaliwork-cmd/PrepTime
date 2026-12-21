import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { quizKeys, quizQuestions } = await import("./questions");
const { checkQuizAnswerAction } = await import("./actions");

describe("home page quick quiz", () => {
  it("has five valid questions from every subject", () => {
    expect(quizQuestions).toHaveLength(5);
    for (const q of quizQuestions) expect(new Set(q.options).size).toBe(4);
    for (const k of quizKeys) expect(k.solution.length).toBeGreaterThan(20);
    expect(new Set(quizQuestions.map((q) => q.subject))).toEqual(new Set(["Mathematics", "Physics", "English"]));
  });

  it("sends no answers or solutions with the page", () => {
    for (const q of quizQuestions) expect(Object.keys(q).sort()).toEqual(["id", "latex", "options", "subject", "text", "topic"]);
  });

  it("gives one question's answer only for a valid pick", async () => {
    expect(await checkQuizAnswerAction(0, 1)).toEqual(quizKeys[0]);
    for (const [i, c] of [[5, 0], [-1, 0], [0, 4], ["0", 1], [0.5, 1]]) expect(await checkQuizAnswerAction(i, c)).toBeNull();
  });
});
