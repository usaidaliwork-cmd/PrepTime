import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";

/**
 * Served at /manifest.webmanifest: the name and icon a phone uses when a student
 * adds Preptime to their home screen. Icons are drawn from src/app/icon.svg.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteConfig.name,
    short_name: siteConfig.name,
    description: siteConfig.description,
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#059669",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
