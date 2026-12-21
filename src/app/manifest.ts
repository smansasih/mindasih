import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MINDASIH - Mindset Development SMANSASIH",
    short_name: "MINDASIH",
    description:
      "Platform Digital Pemetaan dan Pengembangan Pola Pikir SMAN 1 Sumberasih",
    start_url: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#012f5b",
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
