import type { Provider, RegionProviders } from "./types";

/**
 * Brand colours for the platform chips (from the KahanDekhe design system).
 * Matched on a lowercase fragment of TMDB's provider_name.
 */
const COLORS: [string, string][] = [
  ["netflix", "#E5484D"],
  ["prime video", "#3B9EFF"],
  ["amazon video", "#3B9EFF"],
  ["mx player", "#33C48D"],
  ["hotstar", "#7B78FF"],
  ["jiocinema", "#7B78FF"],
  ["zee5", "#B45CF0"],
  ["sony", "#F5B82E"],
  ["aha", "#FF6A3D"],
  ["sun nxt", "#E8C516"],
  ["apple", "#A1A1AA"],
  ["google", "#5AB2FF"],
  ["youtube", "#E5484D"],
];

export function providerColor(name: string) {
  const n = name.toLowerCase();
  return COLORS.find(([k]) => n.includes(k))?.[1] ?? "#8B8896";
}

/** Shorter display names for a few verbose TMDB provider names. */
export function providerLabel(name: string) {
  return name
    .replace(/^Amazon Prime Video.*$/i, "Prime Video")
    .replace(/^Amazon Video$/i, "Prime Video Store")
    .replace(/^Netflix.*with Ads$/i, "Netflix")
    .replace(/^Google Play Movies$/i, "Google TV");
}

/**
 * TMDB/JustWatch don't give per-platform deep links. For platforms with a
 * stable public search URL we open a search for the title there; otherwise we
 * fall back to TMDB's watch page for the title (which links out to each platform).
 * Later this is where affiliate links get added.
 */
const SEARCH_URLS: [string, (q: string) => string][] = [
  ["netflix", (q) => `https://www.netflix.com/search?q=${q}`],
  ["prime video", (q) => `https://www.primevideo.com/search/?phrase=${q}`],
  ["amazon video", (q) => `https://www.primevideo.com/search/?phrase=${q}`],
  ["youtube", (q) => `https://www.youtube.com/results?search_query=${q}`],
  ["apple tv", (q) => `https://tv.apple.com/search?term=${q}`],
];

export function watchUrl(providerName: string, title: string, fallback: string) {
  const n = providerName.toLowerCase();
  const hit = SEARCH_URLS.find(([k]) => n.includes(k));
  return hit ? hit[1](encodeURIComponent(title)) : fallback;
}

export type OfferKind = "stream" | "free" | "rent" | "buy";

export type OfferGroup = { kind: OfferKind; label: string; providers: Provider[] };

const GROUPS: { kind: OfferKind; label: string; keys: (keyof RegionProviders)[] }[] = [
  { kind: "stream", label: "Stream · subscription", keys: ["flatrate"] },
  { kind: "free", label: "Free with ads", keys: ["free", "ads"] },
  { kind: "rent", label: "Rent", keys: ["rent"] },
  { kind: "buy", label: "Buy", keys: ["buy"] },
];

/** Turn TMDB's region block into the four groups the design shows, de-duplicated. */
export function groupOffers(region: RegionProviders | undefined): OfferGroup[] {
  return GROUPS.map(({ kind, label, keys }) => {
    const seen = new Set<string>();
    const providers = keys
      .flatMap((k) => (region?.[k] as Provider[] | undefined) ?? [])
      .sort((a, b) => a.display_priority - b.display_priority)
      .filter((p) => {
        const key = providerLabel(p.provider_name);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    return { kind, label, providers };
  });
}

export function streamingNames(region: RegionProviders | undefined) {
  // A platform can be listed under both subscription and free-with-ads; name it once.
  return [
    ...new Set(
      groupOffers(region)
        .filter((g) => g.kind === "stream" || g.kind === "free")
        .flatMap((g) => g.providers.map((p) => providerLabel(p.provider_name))),
    ),
  ];
}

/** TMDB provider ids for the home-page rails. */
export const HOME_PLATFORMS = [
  { id: 8, name: "Netflix" },
  { id: 119, name: "Prime Video" },
  { id: 2336, name: "JioHotstar" },
];
