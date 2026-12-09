import type { Metadata } from "next";
import { PopularBrowse } from "@/components/PopularBrowse";

export const revalidate = 10800; // 3 hours

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Popular TV shows & web series in India — where to watch online",
    description:
      "The most popular TV shows and web series you can watch in India right now, on Netflix, Prime Video, JioHotstar, SonyLIV and more. See where every season is streaming.",
    alternates: { canonical: "/tv" },
  };
}

export default function TvShowsPage() {
  return <PopularBrowse kind="tv" />;
}
