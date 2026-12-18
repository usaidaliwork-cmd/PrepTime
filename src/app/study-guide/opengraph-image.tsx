import { shareImage, shareImageSize } from "@/lib/shareImage";

export const alt = "Free chapter-wise NET study guide (PDF)";
export const size = shareImageSize;
export const contentType = "image/png";

export default function Image() {
  return shareImage({
    kicker: "Free PDF download",
    headline: "NET study guide, chapter by chapter",
    points: ["Mathematics", "Physics", "English"],
  });
}
