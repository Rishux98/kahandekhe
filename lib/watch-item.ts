import type { TitleSummary } from "./types";

// Plain data helpers, safe for server pages. The Firestore code is in ./watchlist,
// which server pages must not import (it would ship Firestore with the page).

/**
 * A saved title, stored at users/{uid}/watchlist/{kind}-{id} in Firestore.
 * It keeps what a poster card needs, so /watchlist shows instantly with no TMDB call.
 * firestore.rules checks exactly these fields — change both together.
 */
export type WatchItem = {
  kind: "movie" | "tv";
  id: number;
  title: string;
  poster_path: string | null;
  /** Release / first-air date, YYYY-MM-DD or "". */
  date: string;
  original_language: string;
  vote_average: number;
  /** When it was added (ms since epoch); set by the server. */
  addedAt?: number;
};

export function watchKey(kind: WatchItem["kind"], id: number) {
  return `${kind}-${id}`;
}

/** The fields a page passes to the watchlist button, from a movie or show it already has. */
export function toWatchItem(t: TitleSummary): WatchItem {
  const tv = !("title" in t);
  return {
    kind: tv ? "tv" : "movie",
    id: t.id,
    title: "title" in t ? t.title : t.name,
    poster_path: t.poster_path ?? null,
    date: (("title" in t ? t.release_date : t.first_air_date) ?? "").slice(0, 10),
    original_language: t.original_language ?? "",
    vote_average: Math.round((t.vote_average ?? 0) * 10) / 10,
  };
}

/** Back to the shape TitleCard takes. */
export function toTitleSummary(w: WatchItem): TitleSummary {
  const common = { id: w.id, poster_path: w.poster_path, vote_average: w.vote_average, original_language: w.original_language };
  return w.kind === "tv" ? { ...common, name: w.title, first_air_date: w.date } : { ...common, title: w.title, release_date: w.date };
}
