import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Posters, backdrops and profile photos come from TMDB's image CDN.
    remotePatterns: [{ protocol: "https", hostname: "image.tmdb.org", pathname: "/t/p/**" }],
  },
};

export default nextConfig;
