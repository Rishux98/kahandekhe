import type { MovieDetails } from "./types";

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
export function languageName(code: string) {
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
