import type { MetadataRoute } from "next";
import { titleHref, uniqueById } from "@/lib/format";
import { sitemapGenres, type GenrePage } from "@/lib/genres";
import { featuredLanguages } from "@/lib/languages";
import { getPlatforms, type Platform } from "@/lib/platforms";
import { siteUrl } from "@/lib/site";
import { CACHE, getPopularInIndia, getTrending, orEmpty, type Kind } from "@/lib/tmdb";
import type { TitleSummary } from "@/lib/types";

// Rebuilt once a day. The TMDB calls below use the same daily revalidate:
// a shorter one would make Next.js rebuild the sitemap more often.
export const revalidate = 86400;

const POPULAR_PAGES = 5; // 20 titles a page → up to 100 popular movies and 100 shows
const TRENDING_PAGES = 3; // up to 60 trending movies and 60 shows

const STATIC_PAGES: { path: string; changeFrequency: "daily" | "weekly"; priority: number }[] = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/new-on-ott", changeFrequency: "daily", priority: 0.9 },
  { path: "/coming-to-ott", changeFrequency: "daily", priority: 0.9 },
  { path: "/movies", changeFrequency: "daily", priority: 0.8 },
  { path: "/tv", changeFrequency: "daily", priority: 0.8 },
  { path: "/platforms", changeFrequency: "weekly", priority: 0.7 },
];

/** Popular-in-India and trending titles of one kind, without repeats. */
async function titles(kind: Kind): Promise<TitleSummary[]> {
  const pages = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
  const lists = await Promise.all([
    ...pages(POPULAR_PAGES).map((p) => orEmpty<TitleSummary>(getPopularInIndia(kind, p, CACHE.sitemap))),
    ...pages(TRENDING_PAGES).map((p) => orEmpty<TitleSummary>(getTrending(kind, p, CACHE.sitemap))),
  ]);
  return uniqueById(lists.flat());
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [platforms, genres, movies, shows] = await Promise.all([
    // A TMDB outage still leaves a valid sitemap with the static pages.
    getPlatforms().catch((e): Platform[] => {
      console.error(e);
      return [];
    }),
    sitemapGenres().catch((e): GenrePage[] => {
      console.error(e);
      return [];
    }),
    titles("movie"),
    titles("tv"),
  ]);

  return [
    ...STATIC_PAGES.map((p) => ({
      url: `${siteUrl}${p.path === "/" ? "" : p.path}`,
      lastModified: now,
      changeFrequency: p.changeFrequency,
      priority: p.priority,
    })),
    // Add-on channels (e.g. "… Amazon Channel") are left out: their pages are mostly thin.
    ...platforms
      .filter((p) => !p.addOn)
      .map((p) => ({
        url: `${siteUrl}/platform/${p.slug}`,
        lastModified: now,
        changeFrequency: "daily" as const,
        priority: 0.7,
      })),
    ...featuredLanguages().map((l) => ({
      url: `${siteUrl}/language/${l.slug}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...genres.map((g) => ({
      url: `${siteUrl}/genre/${g.slug}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    // Title pages: no lastModified, since we don't know when their data last changed.
    ...[...movies, ...shows].map((t) => ({
      url: `${siteUrl}${titleHref(t)}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
