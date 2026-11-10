import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Pantry Pal",
    short_name: "Pantry Pal",
    description: "Track your kitchen, get reminded before food expires, and cook with what you have.",
    start_url: "/pantry",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FFF6E5",
    theme_color: "#FFF6E5",
    categories: ["food", "lifestyle", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "My kitchen", url: "/pantry", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Scan receipt", url: "/pantry/scan", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Shopping list", url: "/shopping", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Use it up", url: "/recipes/use-it-up", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
