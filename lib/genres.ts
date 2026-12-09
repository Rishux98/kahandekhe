import "server-only";
import { cache } from "react";
import { slugify } from "./format";
import { getGenreList } from "./tmdb";

/**
 * Genres for /genre/[slug]: TMDB's movie and TV genre lists (cached 30 days),
 * merged by name, so /genre/comedy has comedy movies and comedy series.
 * Matched by name, never by hardcoded ids.
 */
export type GenrePage = {
  slug: string;
  name: string;
  /** Genre ids to search movies / series with (any of them). Empty = none of that kind. */
  movieIds: number[];
  tvIds: number[];
  /** TMDB's own ids for this exact name, to redirect old /genre/28-action links. */
  ownIds: number[];
};

/**
 * TMDB names some genres differently for TV ("Action & Adventure") than for movies
 * ("Action", "Adventure"). These fold the matching genre of the other kind into a page.
 */
const ALSO_TV: Record<string, string[]> = {
  Action: ["Action & Adventure"],
  Adventure: ["Action & Adventure"],
  "Science Fiction": ["Sci-Fi & Fantasy"],
  Fantasy: ["Sci-Fi & Fantasy"],
  War: ["War & Politics"],
};
const ALSO_MOVIE: Record<string, string[]> = {
  "Action & Adventure": ["Action", "Adventure"],
  "Sci-Fi & Fantasy": ["Science Fiction", "Fantasy"],
  "War & Politics": ["War"],
};

/** Display names that read badly in titles like "{name} movies on OTT" (the slug keeps TMDB's name). */
const DISPLAY_NAMES: Record<string, string> = { "TV Movie": "Made-for-TV" };

/** Genres too thin or off-topic for a sitemap entry (their pages still work). */
const NOT_IN_SITEMAP = new Set(["tv-movie", "news", "talk", "soap"]);

export const getGenres = cache(async (): Promise<GenrePage[]> => {
  const [movie, tv] = await Promise.all([getGenreList("movie"), getGenreList("tv")]);
  const movieByName = new Map(movie.genres.map((g) => [g.name, g.id]));
  const tvByName = new Map(tv.genres.map((g) => [g.name, g.id]));
  const ids = (names: string[] | undefined, by: Map<string, number>) =>
    (names ?? []).map((n) => by.get(n)).filter((id): id is number => id !== undefined);

  const bySlug = new Map<string, GenrePage>();
  for (const [kind, list] of [["movie", movie.genres], ["tv", tv.genres]] as const) {
    for (const g of list) {
      const slug = slugify(g.name);
      const page = bySlug.get(slug) ?? { slug, name: g.name, movieIds: [], tvIds: [], ownIds: [] };
      page.ownIds.push(g.id);
      if (kind === "movie") page.movieIds.push(g.id);
      else page.tvIds.push(g.id);
      bySlug.set(slug, page);
    }
  }
  for (const page of bySlug.values()) {
    page.tvIds = [...new Set([...page.tvIds, ...ids(ALSO_TV[page.name], tvByName)])];
    page.movieIds = [...new Set([...page.movieIds, ...ids(ALSO_MOVIE[page.name], movieByName)])];
    page.name = DISPLAY_NAMES[page.name] ?? page.name; // after the ALSO_* lookups, which use TMDB's names
  }
  return [...bySlug.values()].sort((a, b) => a.name.localeCompare(b.name));
});

/**
 * Find a genre by slug. Old links like /genre/28-action or /genre/10759-action-adventure
 * match by TMDB id and come back with `alias: true` so the page can redirect.
 */
export async function findGenre(slug: string): Promise<(GenrePage & { alias: boolean }) | null> {
  const all = await getGenres();
  const exact = all.find((g) => g.slug === slug);
  if (exact) return { ...exact, alias: false };
  const id = Number.parseInt(slug, 10);
  const byId = Number.isFinite(id) ? all.find((g) => g.ownIds.includes(id)) : undefined;
  return byId ? { ...byId, alias: true } : null;
}

export async function sitemapGenres() {
  return (await getGenres()).filter((g) => !NOT_IN_SITEMAP.has(g.slug));
}

/** /genre/[slug] link for a genre name as TMDB gives it on a title. */
export function genreHref(name: string) {
  return `/genre/${slugify(name)}`;
}
