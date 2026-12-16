import { shareImage, shareImageSize } from "@/lib/shareImage";

export const alt = "NUST aggregate calculator: NET 75%, FSc 15%, Matric 10%";
export const size = shareImageSize;
export const contentType = "image/png";

export default function Image() {
  return shareImage({
    kicker: "Free tool",
    headline: "NUST aggregate calculator",
    points: ["NET 75%", "FSc 15%", "Matric 10%"],
  });
}
