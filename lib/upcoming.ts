import "server-only";
import { slugify } from "./format";
import { getFeaturedPlatforms, getPlatforms, type Platform } from "./platforms";
import { providerLabel, streamingNames } from "./providers";
import {
  getMovieOtt,
  getRecentIndianTheatrical,
  getShowsAiringSoon,
  getTvNext,
  getUpcomingIndianSeries,
  getUpcomingOttMovies,
  orEmpty,
  REGION,
} from "./tmdb";
import type { MovieSummary, TitleSummary, TvSummary } from "./types";

/**
 * Data for /coming-to-ott. TMDB has no single "coming to OTT" list, so it is built
 * from four sources, each labelled for what it really is:
 *  - movies with a confirmed India digital release date (platform from TMDB's note),
 *  - new seasons of shows already on Indian platforms,
 *  - new Indian series premiering,
 *  - Indian films in theatres recently and not streaming yet (no confirmed date).
 */

export type Upcoming = {
  item: TitleSummary;
  /** YYYY-MM-DD the title arrives (or reached theatres, for "expected"). */
  date: string;
  platform: string | null;
  /** For new seasons: the season number. */
  season?: number;
};

export type ComingToOtt = {
  confirmed: Upcoming[];
  newSeasons: Upcoming[];
  premieres: Upcoming[];
  expected: Upcoming[];
};

/** Each title needs its own lookup; run a few at a time to stay under TMDB's rate limit. */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]!);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

const CONCURRENCY = 8;

/** YYYY-MM-DD, n days from today. */
function daysFromNow(n = 0) {
  return new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
}

/** New seasons are listed only if they premiere within this many days. */
const SEASON_WINDOW_DAYS = 60;

/** "Netflix", "Amazon Prime Video" … → a platform from TMDB's India list, or null for other notes. */
function platformFromNote(note: string | undefined, platforms: Platform[]) {
  if (!note?.trim()) return null;
  const slug = slugify(providerLabel(note));
  return platforms.find((p) => !p.addOn && (p.slug === slug || slug.startsWith(`${p.slug}-`)))?.name ?? null;
}

async function confirmedMovies(platforms: Platform[]): Promise<Upcoming[]> {
  const [p1, p2] = await Promise.all([orEmpty(getUpcomingOttMovies(1)), orEmpty(getUpcomingOttMovies(2))]);
  const movies = [...new Map([...p1, ...p2].map((m) => [m.id, m])).values()];
  const now = daysFromNow();
  const rows = await mapLimit(movies, CONCURRENCY, async (m): Promise<Upcoming | null> => {
    try {
      const d = await getMovieOtt(m.id);
      const digital = (d.release_dates.results.find((r) => r.iso_3166_1 === REGION)?.release_dates ?? [])
        .filter((r) => r.type === 4 && r.release_date.slice(0, 10) >= now)
        .sort((a, b) => a.release_date.localeCompare(b.release_date))[0];
      if (!digital) return null;
      return { item: m, date: digital.release_date.slice(0, 10), platform: platformFromNote(digital.note, platforms) };
    } catch (e) {
      console.error(e);
      return null;
    }
  });
  return rows.filter((r): r is Upcoming => r !== null).sort((a, b) => a.date.localeCompare(b.date));
}

async function newSeasons(featured: Platform[]): Promise<Upcoming[]> {
  const ids = featured.flatMap((p) => p.ids);
  if (!ids.length) return [];
  const [p1, p2] = await Promise.all([orEmpty(getShowsAiringSoon(ids, 1)), orEmpty(getShowsAiringSoon(ids, 2))]);
  const shows: TvSummary[] = [...new Map([...p1, ...p2].map((s) => [s.id, s])).values()];
  const [from, to] = [daysFromNow(), daysFromNow(SEASON_WINDOW_DAYS)];
  const rows = await mapLimit(shows, CONCURRENCY, async (s): Promise<Upcoming | null> => {
    try {
      const t = await getTvNext(s.id);
      const next = t.next_episode_to_air;
      // Only season premieres: weekly episodes of a running season aren't "coming to OTT".
      if (!next?.air_date || next.episode_number !== 1 || next.season_number < 2) return null;
      // The discover filter matches any episode in the window; the premiere itself must be in it too.
      if (next.air_date < from || next.air_date > to) return null;
      return {
        item: s,
        date: next.air_date,
        platform: streamingNames(t["watch/providers"].results[REGION])[0] ?? null,
        season: next.season_number,
      };
    } catch (e) {
      console.error(e);
      return null;
    }
  });
  return rows.filter((r): r is Upcoming => r !== null).sort((a, b) => a.date.localeCompare(b.date));
}

async function premieres(): Promise<Upcoming[]> {
  const shows = await orEmpty(getUpcomingIndianSeries());
  return shows
    .filter((s): s is TvSummary & { first_air_date: string } => Boolean(s.first_air_date))
    .map((s) => ({ item: s, date: s.first_air_date, platform: null }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Recent Indian theatrical releases that aren't streaming in India yet. */
async function expected(skip: Set<number>): Promise<Upcoming[]> {
  const movies = (await orEmpty(getRecentIndianTheatrical())).filter((m) => !skip.has(m.id));
  const rows = await mapLimit(movies, CONCURRENCY, async (m: MovieSummary): Promise<Upcoming | null> => {
    try {
      const d = await getMovieOtt(m.id);
      if (streamingNames(d["watch/providers"].results[REGION]).length) return null; // already on OTT
      const theatrical =
        d.release_dates.results
          .find((r) => r.iso_3166_1 === REGION)
          ?.release_dates.find((r) => r.type === 3 || r.type === 2)
          ?.release_date.slice(0, 10) ?? m.release_date;
      return theatrical ? { item: m, date: theatrical, platform: null } : null;
    } catch (e) {
      console.error(e);
      return null;
    }
  });
  return rows.filter((r): r is Upcoming => r !== null); // TMDB's popularity order: biggest films first
}

export async function getComingToOtt(): Promise<ComingToOtt> {
  const [platforms, featured] = await Promise.all([
    getPlatforms().catch((): Platform[] => []),
    getFeaturedPlatforms().catch((): Platform[] => []),
  ]);
  const [confirmed, seasons, shows] = await Promise.all([confirmedMovies(platforms), newSeasons(featured), premieres()]);
  // A film with a confirmed OTT date belongs in that section, not in "expected".
  const later = await expected(new Set(confirmed.map((c) => c.item.id)));
  return { confirmed, newSeasons: seasons, premieres: shows, expected: later };
}
