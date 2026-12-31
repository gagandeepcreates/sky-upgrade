import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sky Upgrade — Personal Life Tracker",
    short_name: "Sky Upgrade",
    description:
      "Unified personal life tracker for Finance, Skill Board, Diet & Fitness, and Monthly Recaps.",
    start_url: "/",
    display: "standalone",
    background_color: "#D1D0D0",
    theme_color: "#000000",
    icons: [
      {
        src: "/images/finance.jpg",
        sizes: "512x512",
        type: "image/jpeg",
      },
    ],
  };
}
