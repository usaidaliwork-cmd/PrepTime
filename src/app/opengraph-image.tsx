import { shareImage, shareImageSize } from "@/lib/shareImage";

export const alt = "Preptime: free NET mock tests and practice for NUST Engineering";
export const size = shareImageSize;
export const contentType = "image/png";

export default function Image() {
  return shareImage({
    kicker: "NET Engineering practice",
    headline: "Practise for NET the way you will take it.",
    points: ["Timed mocks", "Topic practice", "Step-by-step solutions"],
  });
}
