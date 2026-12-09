import "server-only";
import { cache } from "react";
import { languageName, slugify, slugLang } from "./format";
import { getTmdbLanguages } from "./tmdb";

/**
 * Languages for /language/[slug]. The slug comes from languageName(), the same
 * name movie and TV pages show and link to, so every link lands on its page.
 */
export type Language = { code: string; name: string; slug: string };

/** Indian languages first, then English: the ones the site features (home, sitemap, "other languages"). */
export const FEATURED_LANGUAGES = ["hi", "ta", "te", "ml", "kn", "bn", "mr", "pa", "gu", "en"];

/** The featured languages, without a TMDB call. */
export function featuredLanguages(): Language[] {
  return FEATURED_LANGUAGES.map((code) => ({ code, name: languageName(code), slug: slugLang(code) }));
}

const allLanguages = cache(async () => {
  const list = await getTmdbLanguages();
  return list.filter((l) => l.iso_639_1 !== "xx");
});

/**
 * Find a language by its slug. Other spellings (TMDB's "oriya", the browser's
 * "bangla") also match, and come back with `alias: true` so the page can redirect.
 */
export async function findLanguage(slug: string): Promise<(Language & { alias: boolean }) | null> {
  const featured = featuredLanguages().find((l) => l.slug === slug);
  if (featured) return { ...featured, alias: false };

  const list = await allLanguages();
  const exact = list.find((l) => slugLang(l.iso_639_1) === slug);
  const other = exact ?? list.find((l) => slugify(l.english_name) === slug || aliasSlug(l.iso_639_1) === slug);
  if (!other) return null;
  const code = other.iso_639_1;
  return { code, name: languageName(code), slug: slugLang(code), alias: !exact };
}

/** The browser's own name for a code, in case it differs from ours (e.g. "bangla"). */
function aliasSlug(code: string) {
  try {
    return slugify(new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? "");
  } catch {
    return "";
  }
}
