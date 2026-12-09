import "server-only";
import type { Genre, MovieDetails, MovieOtt, MovieSummary, Paged, PersonDetails, SearchResult, SeasonProviders, TvDetails, TvNext, TvSummary, Video, WatchProvider } from "./types";

/**
 * The single place the app talks to TMDB.
 * Every page goes through these functions, so caching rules live here.
 * When Redis is added later (for search + rate limiting), it plugs in here too.
 */

const BASE = process.env.TMDB_API_BASE ?? "https://api.themoviedb.org/3";
export const REGION = "IN";
const LANGUAGE = "en-IN";
// Trailers in Indian languages and English, plus ones with no language set.
const VIDEO_LANGUAGES = "hi,en,ta,te,ml,kn,null";

// How long Next.js keeps each kind of response before refetching (seconds).
export const CACHE = {
  details: 60 * 60 * 12, // includes where-to-watch, which JustWatch updates daily
  lists: 60 * 60 * 3, // trending, popular, new releases
  search: 60 * 60, // search results
  providers: 60 * 60 * 24 * 30, // India's list of streaming platforms barely changes
  sitemap: 60 * 60 * 24, // the sitemap is rebuilt daily; its lists must not refresh sooner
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
      include_video_language: VIDEO_LANGUAGES,
    },
    CACHE.details,
  );
}

export function getTv(id: number) {
  return tmdb<TvDetails>(
    `/tv/${id}`,
    {
      append_to_response: "aggregate_credits,videos,content_ratings,watch/providers,recommendations,similar",
      include_video_language: VIDEO_LANGUAGES,
    },
    CACHE.details,
  );
}

/** A person with every movie and show they acted in or worked on. */
export function getPerson(id: number) {
  return tmdb<PersonDetails>(`/person/${id}`, { append_to_response: "combined_credits,external_ids" }, CACHE.details);
}

/** Where one season is available (it can differ from the show as a whole). */
export function getTvSeasonProviders(id: number, season: number) {
  return tmdb<SeasonProviders>(`/tv/${id}/season/${season}/watch/providers`, {}, CACHE.details);
}

/** Trailers and teasers made for one season (many shows have them only for later seasons). */
export function getTvSeasonVideos(id: number, season: number) {
  return tmdb<{ results: Video[] }>(
    `/tv/${id}/season/${season}/videos`,
    { include_video_language: VIDEO_LANGUAGES },
    CACHE.details,
  );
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

/** Every streaming platform TMDB/JustWatch track in India. Cached for 30 days. */
export function getIndiaProviders() {
  return tmdb<{ results: WatchProvider[] }>(`/watch/providers/movie`, { watch_region: REGION }, CACHE.providers);
}

/** Every language TMDB knows (ISO 639-1 codes). Cached for 30 days. */
export function getTmdbLanguages() {
  return tmdb<{ iso_639_1: string; english_name: string; name: string }[]>(`/configuration/languages`, {}, CACHE.providers);
}

export type Kind = "movie" | "tv";
type ListOf<K extends Kind> = Paged<K extends "movie" ? MovieSummary : TvSummary>;

function today() {
  return daysFromNow(0);
}

/** YYYY-MM-DD, n days from today (negative = in the past). */
function daysFromNow(n: number) {
  return new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Titles on one platform in India (a platform can have several TMDB ids, e.g.
 * Prime Video with and without ads). "new" = latest released first, "popular" = most popular first.
 */
export function getPlatformTitles<K extends Kind>(kind: K, providerIds: number[], sort: "new" | "popular", page = 1) {
  const date = kind === "movie" ? "primary_release_date" : "first_air_date";
  return tmdb<ListOf<K>>(
    `/discover/${kind}`,
    {
      watch_region: REGION,
      with_watch_providers: providerIds.join("|"),
      sort_by: sort === "new" ? `${date}.desc` : "popularity.desc",
      // Hide titles dated in the future, and obscure entries with almost no votes.
      [`${date}.lte`]: today(),
      "vote_count.gte": sort === "new" ? 5 : 20,
      page,
    },
    CACHE.lists,
  );
}

/** Trending worldwide on TMDB this week. */
export function getTrending<K extends Kind>(kind: K, page = 1, revalidate: number = CACHE.lists) {
  return tmdb<ListOf<K>>(`/trending/${kind}/week`, { page }, revalidate);
}

/** Popular titles you can watch in India (on any platform, to stream, rent or buy). */
export function getPopularInIndia<K extends Kind>(kind: K, page = 1, revalidate: number = CACHE.lists) {
  return tmdb<ListOf<K>>(
    `/discover/${kind}`,
    {
      watch_region: REGION,
      with_watch_monetization_types: "flatrate|free|ads|rent|buy",
      sort_by: "popularity.desc",
      "vote_count.gte": 20,
      page,
    },
    revalidate,
  );
}

// ---- by language --------------------------------------------------------

/**
 * Titles in one original language that you can watch in India.
 * "new" = latest released first (streaming only), "popular", "top" = best rated with enough votes.
 */
export function getLanguageTitles<K extends Kind>(kind: K, language: string, sort: "new" | "popular" | "top", page = 1) {
  const date = kind === "movie" ? "primary_release_date" : "first_air_date";
  return tmdb<ListOf<K>>(
    `/discover/${kind}`,
    {
      with_original_language: language,
      watch_region: REGION,
      with_watch_monetization_types: sort === "new" ? "flatrate|free|ads" : "flatrate|free|ads|rent|buy",
      sort_by: sort === "new" ? `${date}.desc` : sort === "top" ? "vote_average.desc" : "popularity.desc",
      [`${date}.lte`]: today(),
      "vote_count.gte": sort === "top" ? 100 : sort === "new" ? 3 : 10,
      page,
    },
    CACHE.lists,
  );
}

// ---- by genre -----------------------------------------------------------

/** TMDB's genre list for movies or for TV (they differ). Cached for 30 days. */
export function getGenreList(kind: Kind) {
  return tmdb<{ genres: Genre[] }>(`/genre/${kind}/list`, {}, CACHE.providers);
}

/**
 * Titles in any of these genres that you can watch in India.
 * "new" = latest released first (streaming only), "popular", "top" = best rated with enough votes.
 * `indian` keeps only titles made in India.
 */
export function getGenreTitles<K extends Kind>(
  kind: K,
  genreIds: number[],
  sort: "new" | "popular" | "top",
  { indian = false }: { indian?: boolean } = {},
) {
  const date = kind === "movie" ? "primary_release_date" : "first_air_date";
  return tmdb<ListOf<K>>(
    `/discover/${kind}`,
    {
      with_genres: genreIds.join("|"), // "|" = any of them
      with_origin_country: indian ? REGION : undefined,
      watch_region: REGION,
      with_watch_monetization_types: sort === "new" ? "flatrate|free|ads" : "flatrate|free|ads|rent|buy",
      sort_by: sort === "new" ? `${date}.desc` : sort === "top" ? "vote_average.desc" : "popularity.desc",
      [`${date}.lte`]: today(),
      "vote_count.gte": sort === "top" ? 300 : sort === "new" ? 5 : 20,
    },
    CACHE.lists,
  );
}

// ---- coming to OTT --------------------------------------------------------

/** Movies with an India digital (OTT) release date in the next 90 days. */
export function getUpcomingOttMovies(page = 1) {
  return tmdb<Paged<MovieSummary>>(
    `/discover/movie`,
    {
      region: REGION,
      with_release_type: 4, // 4 = digital
      "release_date.gte": today(),
      "release_date.lte": daysFromNow(90),
      sort_by: "popularity.desc",
      page,
    },
    CACHE.lists,
  );
}

/** Indian films that reached theatres 3–10 weeks ago: the usual wait before OTT. */
export function getRecentIndianTheatrical() {
  return tmdb<Paged<MovieSummary>>(
    `/discover/movie`,
    {
      region: REGION,
      with_origin_country: REGION,
      with_release_type: "2|3", // theatrical (limited or wide)
      "release_date.gte": daysFromNow(-70),
      "release_date.lte": daysFromNow(-21),
      sort_by: "popularity.desc",
      "vote_count.gte": 1,
    },
    CACHE.lists,
  );
}

/** Shows on these platforms in India with an episode airing in the next 60 days. */
export function getShowsAiringSoon(providerIds: number[], page = 1) {
  return tmdb<Paged<TvSummary>>(
    `/discover/tv`,
    {
      watch_region: REGION,
      with_watch_providers: providerIds.join("|"),
      "air_date.gte": today(),
      "air_date.lte": daysFromNow(60),
      sort_by: "popularity.desc",
      page,
    },
    CACHE.lists,
  );
}

/** New Indian series premiering in the next 90 days. */
export function getUpcomingIndianSeries() {
  return tmdb<Paged<TvSummary>>(
    `/discover/tv`,
    {
      with_origin_country: REGION,
      "first_air_date.gte": daysFromNow(1),
      "first_air_date.lte": daysFromNow(90),
      sort_by: "popularity.desc",
    },
    CACHE.lists,
  );
}

/** Light movie lookup: release dates (incl. the OTT date and platform note) and availability. */
export function getMovieOtt(id: number) {
  return tmdb<MovieOtt>(`/movie/${id}`, { append_to_response: "release_dates,watch/providers" }, CACHE.details);
}

/** Light show lookup: next episode and availability. */
export function getTvNext(id: number) {
  return tmdb<TvNext>(`/tv/${id}`, { append_to_response: "watch/providers" }, CACHE.details);
}

export function searchMulti(query: string, page = 1) {
  return tmdb<Paged<SearchResult>>(
    `/search/multi`,
    { query, page, region: REGION, include_adult: "false" },
    CACHE.search,
  );
}

// ---- images -------------------------------------------------------------

type LogoSize = "w45" | "w92" | "w154";
type PosterSize = "w92" | "w185" | "w342" | "w500" | "w780";
type BackdropSize = "w780" | "w1280" | "original";
type ProfileSize = "w185" | "h632";

export function img(path: string | null | undefined, size: PosterSize | BackdropSize | ProfileSize | LogoSize) {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
}

// ---- helpers ------------------------------------------------------------

/** For list sections: a failing TMDB call shows an empty section instead of breaking the page. */
export async function orEmpty<T>(p: Promise<{ results: T[] }>): Promise<T[]> {
  try {
    return (await p).results;
  } catch (e) {
    console.error(e);
    return [];
  }
}
