import type { Metadata } from "next";
import { PopularBrowse } from "@/components/PopularBrowse";

export const revalidate = 10800; // 3 hours

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Popular movies in India — where to watch online",
    description:
      "The most popular movies you can watch in India right now, on Netflix, Prime Video, JioHotstar, Zee5 and more. See where each one is streaming.",
    alternates: { canonical: "/movies" },
  };
}

export default function MoviesPage() {
  return <PopularBrowse kind="movie" />;
}
