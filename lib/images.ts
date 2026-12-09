/** TMDB image URLs. Safe in server and browser code (no token involved). */
type LogoSize = "w45" | "w92" | "w154";
type PosterSize = "w92" | "w185" | "w342" | "w500" | "w780";
type BackdropSize = "w780" | "w1280" | "original";
type ProfileSize = "w185" | "h632";

export function img(path: string | null | undefined, size: PosterSize | BackdropSize | ProfileSize | LogoSize) {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
}

