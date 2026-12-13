import { describe, expect, it } from "vitest";
import { validateBank } from "./import/questions";
import { csvToQuestions, parseCsv } from "./csv";

describe("CSV reader", () => {
  it("handles quotes, commas, quotes inside quotes and line breaks", () => {
    const rows = parseCsv('a,b,c\r\n"x, y","say ""hi""","two\nlines"\n\n1,,3');
    expect(rows).toEqual([["a", "b", "c"], ["x, y", 'say "hi"', "two\nlines"], ["1", "", "3"]]);
  });

  it("turns a spreadsheet export into bank-format questions that pass validation", () => {
    const csv = [
      "﻿ID,Topic,Subtopic,Difficulty,Question,Option A,Option B,Option C,Option D,Answer,Solution",
      'PHY-CS-1,Optics,Lenses,Easy,"Focal length, in cm?",10,20,30,40,b,"f = 20"',
      "MATH-CS-2,Algebra,,medium,$x^2=4$; x?,$2$,$3$,$4$,$5$,A,",
    ].join("\n");
    const { items, error } = csvToQuestions(csv);
    expect(error).toBeUndefined();
    expect(items[0]).toMatchObject({ id: "PHY-CS-1", difficulty: "easy", options: ["10", "20", "30", "40"], answer: "B", question: "Focal length, in cm?" });
    const { questions, problems } = validateBank(items.slice(0, 1), "PHY");
    expect(problems).toEqual([]);
    expect(questions[0]).toMatchObject({ correct_option: 1, topic: "Optics", subtopic: "Lenses" });
  });

  it("names the missing columns", () => {
    expect(csvToQuestions("id,topic\nX-1,Optics").error).toMatch(/difficulty.*question.*answer.*option_a/);
    expect(csvToQuestions("id,topic").error).toMatch(/header row/);
  });
});
