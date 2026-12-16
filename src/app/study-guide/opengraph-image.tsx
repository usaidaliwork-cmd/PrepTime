import { shareImage, shareImageSize } from "@/lib/shareImage";

export const alt = "Free NET Maths and Physics formula guide (PDF)";
export const size = shareImageSize;
export const contentType = "image/png";

export default function Image() {
  return shareImage({
    kicker: "Free PDF download",
    headline: "NET formula & topic guide",
    points: ["Mathematics", "Physics", "English"],
  });
}
