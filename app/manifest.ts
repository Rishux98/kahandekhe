import type { MetadataRoute } from "next";

/** Web app manifest: name and icons for "Add to home screen" on Android. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KahanDekhe — Where to watch in India",
    short_name: "KahanDekhe",
    description: "Find where to watch any movie or TV show in India.",
    start_url: "/",
    display: "standalone",
    background_color: "#121215",
    theme_color: "#121215",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
