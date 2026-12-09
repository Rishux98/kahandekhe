import { isTv, titleDate } from "./format";
import type { PersonCredit, PersonDetails, TitleSummary } from "./types";

/**
 * Turns TMDB's combined_credits into what a person page shows: one row per title
 * (all their roles on it merged), without talk-show, news and "Self" appearances.
 */

export type Credit = {
  item: TitleSummary;
  /** "Abhishek Tripathi", "Director, Writer" … */
  roles: string[];
  date: string;
  acted: boolean;
  crew: boolean;
};

const TALK_OR_NEWS = new Set([10767, 10763]); // TMDB TV genres "Talk" and "News"
const SELF = /^(self|himself|herself|themselves)\b/i;
const SKIP_JOBS = new Set(["Thanks"]);

function keep(c: PersonCredit, asCast: boolean) {
  if (c.genre_ids?.some((g) => TALK_OR_NEWS.has(g))) return false;
  if (asCast && SELF.test(c.character ?? "")) return false;
  if (!asCast && SKIP_JOBS.has(c.job ?? "")) return false;
  return true;
}

export function credits(p: PersonDetails): Credit[] {
  const byTitle = new Map<string, Credit>();
  const add = (c: PersonCredit, asCast: boolean) => {
    if (!keep(c, asCast)) return;
    const key = `${c.media_type}${c.id}`;
    const row = byTitle.get(key) ?? { item: c, roles: [], date: titleDate(c) ?? "", acted: false, crew: false };
    const role = asCast ? c.character?.trim() : c.job;
    if (role && !row.roles.includes(role)) row.roles.push(role);
    if (asCast) row.acted = true;
    else row.crew = true;
    byTitle.set(key, row);
  };
  p.combined_credits.cast.forEach((c) => add(c, true));
  p.combined_credits.crew.forEach((c) => add(c, false));
  // Newest first; announced titles without a date go on top, like "upcoming".
  return [...byTitle.values()].sort((a, b) => (b.date || "9999").localeCompare(a.date || "9999"));
}

/** Their best-known titles: most-voted work in their main department (acting, or directing/writing …). */
export function knownFor(p: PersonDetails, all: Credit[], count = 12): Credit[] {
  const acting = p.known_for_department === "Acting";
  const main = all.filter((c) => (acting ? c.acted : c.crew));
  const pool = main.length ? main : all;
  return [...pool].sort((a, b) => (b.item.vote_count ?? 0) - (a.item.vote_count ?? 0)).slice(0, count);
}

export function splitByKind(all: Credit[]) {
  return { movies: all.filter((c) => !isTv(c.item)), shows: all.filter((c) => isTv(c.item)) };
}
