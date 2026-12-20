import { shareImage, shareImageSize } from "@/lib/shareImage";

export const alt = "Free NET Engineering books: 7,000+ practice MCQs and worked solutions (PDF)";
export const size = shareImageSize;
export const contentType = "image/png";

export default function Image() {
  return shareImage({
    kicker: "Free PDF books",
    headline: "7,000+ NET MCQs with worked solutions",
    points: ["Mathematics", "Physics", "English"],
  });
}
