import type { StaticImageData } from "next/image";
import practiceCover from "@/assets/book-practice-mcqs.webp";
import solutionsCover from "@/assets/book-worked-solutions.webp";

/** The free books. The PDFs live in public/downloads; page counts and sizes are for those files. */
export const books: { id: "practice-mcqs" | "worked-solutions"; title: string; kind: string; file: string; cover: StaticImageData; text: string; points: string[]; pages: number; size: string }[] = [
  {
    id: "practice-mcqs",
    title: "NET Engineering: 7,000+ Practice MCQs",
    kind: "Question book",
    file: "/downloads/NET-Engineering-7000-Practice-MCQs.pdf",
    cover: practiceCover,
    text: "Maths, Physics and English questions, sorted by chapter and difficulty.",
    points: ["7,062 MCQs in 38 chapters", "Study guide with key topics and formulas", "Answer key at the end"],
    pages: 371,
    size: "5.1 MB",
  },
  {
    id: "worked-solutions",
    title: "NET Engineering: 7,000+ Worked Solutions",
    kind: "Answer book",
    file: "/downloads/NET-Engineering-7000-Worked-Solutions.pdf",
    cover: solutionsCover,
    text: "An answer and explanation for every question in the question book.",
    points: ["Worked solutions and short explanations", "Same chapters and question numbers", "Use it side by side with the question book"],
    pages: 340,
    size: "5.4 MB",
  },
];
