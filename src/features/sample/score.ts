import type { SampleAnswers, SampleKey, SampleQuestion } from "./types";

export type SubjectScore = { subject: string; correct: number; total: number };

export function scoreSample(questions: SampleQuestion[], keys: SampleKey[], answers: SampleAnswers) {
  const subjects = new Map<string, SubjectScore>();
  let correct = 0;
  questions.forEach((q, i) => {
    const s = subjects.get(q.subject) ?? { subject: q.subject, correct: 0, total: 0 };
    s.total += 1;
    if (answers[i] === keys[i].correct) {
      s.correct += 1;
      correct += 1;
    }
    subjects.set(q.subject, s);
  });
  return { correct, total: questions.length, subjects: [...subjects.values()] };
}
