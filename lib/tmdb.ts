import "server-only";
import type { MovieDetails, MovieSummary, Paged, SearchResult, SeasonProviders, TvDetails } from "./types";

/**
 * The single place the app talks to TMDB.
 * Every page goes through these functions, so caching rules live here.
 * When Redis is added later (for search + rate limiting), it plugs in here too.
 */

const BASE = process.env.TMDB_API_BASE ?? "https://api.themoviedb.org/3";
export const REGION = "IN";
const LANGUAGE = "en-IN";

// How long Next.js keeps each kind of response before refetching (seconds).
export const CACHE = {
  details: 60 * 60 * 12, // includes where-to-watch, which JustWatch updates daily
  lists: 60 * 60 * 3, // trending, popular, new releases
  search: 60 * 60, // search results
} as const;

export class TmdbError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
  }
}

export function hasTmdbToken() {
  return Boolean(process.env.TMDB_READ_TOKEN);
}

async function tmdb<T>(
  path: string,
  params: Record<string, string | number | undefined>,
  revalidate: number,
): Promise<T> {
  const token = process.env.TMDB_READ_TOKEN;
  if (!token) throw new TmdbError("TMDB_READ_TOKEN is not set. Copy .env.example to .env.local and add it.");

  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries({ language: LANGUAGE, ...params })) {
    if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  }

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    next: { revalidate, tags: ["tmdb"] },
  });

  if (res.status === 404) throw new TmdbError("Not found", 404);
  if (!res.ok) throw new TmdbError(`TMDB ${res.status} on ${path}`, res.status);
  return (await res.json()) as T;
}

export function getMovie(id: number) {
  return tmdb<MovieDetails>(
    `/movie/${id}`,
    {
      append_to_response: "credits,videos,release_dates,watch/providers,recommendations,similar",
      include_video_language: "hi,en,ta,te,ml,kn,null",
    },
    CACHE.details,
  );
}

export function getTv(id: number) {
  return tmdb<TvDetails>(
    `/tv/${id}`,
    {
      append_to_response: "aggregate_credits,videos,content_ratings,watch/providers,recommendations,similar",
      include_video_language: "hi,en,ta,te,ml,kn,null",
    },
    CACHE.details,
  );
}

/** Where one season is available (it can differ from the show as a whole). */
export function getTvSeasonProviders(id: number, season: number) {
  return tmdb<SeasonProviders>(`/tv/${id}/season/${season}/watch/providers`, {}, CACHE.details);
}

export function getTrendingMovies() {
  return tmdb<Paged<MovieSummary>>(`/trending/movie/day`, {}, CACHE.lists);
}

/** Popular films made in India. */
export function getPopularIndianMovies(language?: string) {
  return tmdb<Paged<MovieSummary>>(
    `/discover/movie`,
    {
      region: REGION,
      with_origin_country: REGION,
      with_original_language: language,
      sort_by: "popularity.desc",
      "vote_count.gte": 20,
    },
    CACHE.lists,
  );
}

/** Movies currently streaming on one platform in India, newest first. */
export function getMoviesOnProvider(providerId: number) {
  return tmdb<Paged<MovieSummary>>(
    `/discover/movie`,
    {
      watch_region: REGION,
      with_watch_providers: providerId,
      with_watch_monetization_types: "flatrate",
      sort_by: "primary_release_date.desc",
      "vote_count.gte": 10,
    },
    CACHE.lists,
  );
}

export function searchMulti(query: string, page = 1) {
  return tmdb<Paged<SearchResult>>(
    `/search/multi`,
    { query, page, region: REGION, include_adult: "false" },
    CACHE.search,
  );
}

// ---- images -------------------------------------------------------------

type PosterSize = "w92" | "w185" | "w342" | "w500" | "w780";
type BackdropSize = "w780" | "w1280" | "original";
type ProfileSize = "w185" | "h632";

export function img(path: string | null | undefined, size: PosterSize | BackdropSize | ProfileSize) {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
}
