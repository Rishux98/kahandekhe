import type { MovieDetails, TitleSummary, TvDetails, TvSummary, Video } from "./types";

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** /movie/603692-john-wick-chapter-4 — the id keeps it unique, the words help SEO. */
export function movieHref(m: { id: number; title: string }) {
  const s = slugify(m.title);
  return `/movie/${m.id}${s ? `-${s}` : ""}`;
}

export function parseIdFromSlug(slug: string) {
  const id = Number.parseInt(slug, 10);
  return Number.isFinite(id) && id > 0 ? id : null;
}

export function year(date?: string | null) {
  return date ? date.slice(0, 4) : "";
}

export function runtime(min: number | null | undefined) {
  if (!min) return "";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

const langNames = new Intl.DisplayNames(["en"], { type: "language" });

/** Names Indian viewers search for, where the browser's list says otherwise (it says "Bangla"). */
const LANGUAGE_NAMES: Record<string, string> = {
  bn: "Bengali",
  cn: "Cantonese", // TMDB's own code; not a real ISO code, so the browser doesn't know it
  xx: "No language",
};

/** The one name used for a language everywhere: on pages, in links and in /language/[slug]. */
export function languageName(code: string) {
  if (LANGUAGE_NAMES[code]) return LANGUAGE_NAMES[code];
  try {
    return langNames.of(code) ?? code;
  } catch {
    return code;
  }
}

export function formatDate(iso?: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** India-specific release info from TMDB's release_dates block. */
export function indiaRelease(movie: MovieDetails) {
  const dates = movie.release_dates.results.find((r) => r.iso_3166_1 === "IN")?.release_dates ?? [];
  const certification = dates.find((d) => d.certification)?.certification ?? "";
  const theatrical = dates.find((d) => d.type === 3 || d.type === 2)?.release_date ?? movie.release_date ?? "";
  const digital = dates.find((d) => d.type === 4)?.release_date ?? "";
  return { certification, theatrical, digital };
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

/** /tv/101352-panchayat */
export function tvHref(t: { id: number; name: string }) {
  const s = slugify(t.name);
  return `/tv/${t.id}${s ? `-${s}` : ""}`;
}

export function isTv(t: TitleSummary): t is TvSummary {
  return !("title" in t);
}

/** Link for a movie or a show. */
export function titleHref(t: TitleSummary) {
  return isTv(t) ? tvHref(t) : movieHref(t);
}

export function titleName(t: TitleSummary) {
  return isTv(t) ? t.name : t.title;
}

export function titleDate(t: TitleSummary) {
  return isTv(t) ? t.first_air_date : t.release_date;
}

/** "A", "A and B", "A, B and C" */
export function listJoin(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

/** "hi" → "hindi", "bn" → "bengali": the slug of /language/[slug]. */
export function slugLang(code: string) {
  return slugify(languageName(code));
}

export type TvStatus = { label: "Ongoing" | "Ended" | "Cancelled" | "Upcoming"; ended: boolean };

/** TMDB's status words, turned into what a viewer cares about. */
export function tvStatus(t: TvDetails): TvStatus {
  if (t.status === "Ended") return { label: "Ended", ended: true };
  if (t.status === "Canceled") return { label: "Cancelled", ended: true };
  const today = new Date().toISOString().slice(0, 10);
  if (!t.first_air_date || t.first_air_date > today) return { label: "Upcoming", ended: false };
  return { label: "Ongoing", ended: false };
}

/** India's content rating for a show, e.g. "U/A 13+". */
export function indiaTvRating(t: TvDetails) {
  return t.content_ratings.results.find((r) => r.iso_3166_1 === "IN")?.rating ?? "";
}

/** Movies and shows mixed together, latest release first, without duplicates. */
export function newestFirst(items: TitleSummary[]) {
  const seen = new Set<string>();
  return items
    .filter((t) => {
      const key = `${isTv(t) ? "tv" : "movie"}${t.id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => (titleDate(b) ?? "").localeCompare(titleDate(a) ?? ""));
}

/** Drop repeats (TMDB pages can overlap when popularity shifts between calls). */
export function uniqueById<T extends { id: number }>(items: T[]) {
  const seen = new Set<number>();
  return items.filter((t) => (seen.has(t.id) ? false : (seen.add(t.id), true)));
}

/** Best YouTube trailer from TMDB's videos: official first. Teasers count only if asked for. */
export function pickTrailer(videos: Video[], { teasers = false } = {}) {
  const types = teasers ? ["Trailer", "Teaser"] : ["Trailer"];
  for (const type of types) {
    const yt = videos.filter((v) => v.site === "YouTube" && v.type === type);
    const hit = yt.find((v) => v.official) ?? yt[0];
    if (hit) return hit;
  }
  return null;
}

/** /person/1485519-jitendra-kumar */
export function personHref(p: { id: number; name: string }) {
  const s = slugify(p.name);
  return `/person/${p.id}${s ? `-${s}` : ""}`;
}

/** Whole years between two dates (to today if no end). */
export function age(birthday: string, until?: string | null) {
  const b = new Date(`${birthday}T00:00:00Z`);
  const e = until ? new Date(`${until}T00:00:00Z`) : new Date();
  let years = e.getUTCFullYear() - b.getUTCFullYear();
  if (e.getUTCMonth() < b.getUTCMonth() || (e.getUTCMonth() === b.getUTCMonth() && e.getUTCDate() < b.getUTCDate())) years--;
  return years;
}
