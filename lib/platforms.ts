import "server-only";
import { cache } from "react";
import { slugify } from "./format";
import { providerLabel } from "./providers";
import { getIndiaProviders, REGION } from "./tmdb";

/**
 * Streaming platforms in India, built from TMDB's provider list (cached 30 days)
 * and matched by name, never by hardcoded ids. TMDB entries that share a display
 * name ("Amazon Prime Video", "Amazon Prime Video with Ads") become one platform.
 */
export type Platform = {
  slug: string;
  name: string;
  ids: number[];
  logo: string | null;
  /** Lower = more prominent in India (TMDB's display priority). */
  priority: number;
  /** A paid add-on inside another app, e.g. "Lionsgate Play Amazon Channel". */
  addOn: boolean;
};

/** The big ones, by display name. Used for home rails and /new-on-ott. */
export const FEATURED = ["Netflix", "Prime Video", "JioHotstar", "Zee5", "SonyLIV", "Sun NXT", "aha", "Hoichoi", "MX Player"];

export const getPlatforms = cache(async (): Promise<Platform[]> => {
  const { results } = await getIndiaProviders();
  const bySlug = new Map<string, Platform>();
  for (const p of results) {
    const name = providerLabel(p.provider_name);
    const slug = slugify(name);
    if (!slug) continue;
    const priority = p.display_priorities?.[REGION] ?? p.display_priority;
    const existing = bySlug.get(slug);
    if (existing) {
      existing.ids.push(p.provider_id);
      // Keep the logo and rank of the most prominent entry.
      if (priority < existing.priority) Object.assign(existing, { priority, logo: p.logo_path });
    } else {
      bySlug.set(slug, { slug, name, ids: [p.provider_id], logo: p.logo_path, priority, addOn: /\bchannel\b/i.test(name) });
    }
  }
  return [...bySlug.values()].sort((a, b) => a.priority - b.priority);
});

export async function getPlatform(slug: string) {
  return (await getPlatforms()).find((p) => p.slug === slug) ?? null;
}

/** Featured platforms that exist in TMDB's list, in FEATURED order. */
export async function getFeaturedPlatforms(names: string[] = FEATURED) {
  const all = await getPlatforms();
  return names.map((n) => all.find((p) => p.slug === slugify(n))).filter((p): p is Platform => Boolean(p));
}
