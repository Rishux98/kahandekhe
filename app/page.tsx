import type { Metadata } from "next";
import Link from "next/link";
import { AdSlot } from "@/components/AdSlot";
import { HeroCards, type HeroCard } from "@/components/HeroCards";
import { SearchIcon } from "@/components/icons";
import { Rail, TitleCard } from "@/components/TitleCard";
import { newestFirst } from "@/lib/format";
import { getFeaturedPlatforms, type Platform } from "@/lib/platforms";
import type { TitleSummary } from "@/lib/types";
import { getPlatformTitles, getPopularIndianMovies, getTrendingMovies, hasTmdbToken, orEmpty } from "@/lib/tmdb";

export const revalidate = 10800; // 3 hours

const GENRES = ["Action", "Comedy", "Drama", "Thriller", "Romance", "Horror", "Crime", "Family", "Animation", "Documentary"];
const LANGS = [
  ["Hindi", "hi"],
  ["Tamil", "ta"],
  ["Telugu", "te"],
  ["Malayalam", "ml"],
  ["Kannada", "kn"],
  ["Bengali", "bn"],
];

// Platforms with a "New on …" rail, matched by name against TMDB's India list.
const HOME_PLATFORMS = ["Netflix", "Prime Video", "JioHotstar"];

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: { absolute: "KahanDekhe — Where to watch movies & web series online in India" },
    description:
      "Find where to watch any movie or TV show in India — Netflix, Prime Video, JioHotstar, Zee5, SonyLIV, Aha and more. See what's new on OTT, trending and popular, all in one place.",
    alternates: { canonical: "/" },
  };
}

/** Newest movies and series on one platform, mixed. A failing call just empties the rail. */
async function newOn(p: Platform) {
  const [movies, tv] = await Promise.all([
    orEmpty(getPlatformTitles("movie", p.ids, "new")),
    orEmpty(getPlatformTitles("tv", p.ids, "new")),
  ]);
  return { platform: p, items: newestFirst([...movies, ...tv]).slice(0, 16) };
}

/** One poster per platform rail (so the back of the card can name the platform), topped up from trending. */
function heroCards(rails: { platform: Platform; items: TitleSummary[] }[], trending: TitleSummary[]): HeroCard[] {
  const seen = new Set<number>();
  const cards: HeroCard[] = [];
  for (const { platform, items } of rails) {
    const t = items.find((x) => x.poster_path && !seen.has(x.id));
    if (t) {
      seen.add(t.id);
      cards.push({ item: t, platform });
    }
  }
  for (const t of trending) {
    if (cards.length >= 3) break;
    if (t.poster_path && !seen.has(t.id)) {
      seen.add(t.id);
      cards.push({ item: t, platform: null });
    }
  }
  return cards.slice(0, 3);
}

export default async function Home() {
  const ready = hasTmdbToken();
  const platforms = ready ? await getFeaturedPlatforms(HOME_PLATFORMS).catch(() => []) : [];
  const [trending, indian, rails] = ready
    ? await Promise.all([orEmpty(getTrendingMovies()), orEmpty(getPopularIndianMovies()), Promise.all(platforms.map(newOn))])
    : [[], [], []];

  return (
    <main>
      <section className="hero wrap">
        <div className="hero-main">
          <p className="t-cap" style={{ marginBottom: 12 }}>
            Netflix · Prime Video · JioHotstar · Zee5 · SonyLIV · Aha and more
          </p>
          <h1 className="t-display" style={{ maxWidth: 900 }}>
            Kya dekhna hai? <span style={{ color: "var(--ac)" }}>Kahan dekhe?</span>
          </h1>
          <p className="t-body mu" style={{ margin: "16px 0 28px", maxWidth: 620 }}>
            Search any movie or show to find where to watch it in India — stream, rent or buy.
          </p>
          <form className="hero-search" role="search" action="/search">
            <SearchIcon size={22} />
            <label className="sr" htmlFor="hq">
              Search movies and shows
            </label>
            <input id="hq" name="q" type="search" placeholder="Try “Kalki”, “Panchayat” or “Manjummel Boys”" autoComplete="off" />
            <button className="btn btn-pri btn-lg" type="submit">
              <SearchIcon size={18} />
              <span>Find where to watch</span>
            </button>
          </form>
        </div>
        <HeroCards cards={heroCards(rails, trending)} />
      </section>

      <div className="wrap stack" style={{ gap: 56 }}>
        {!ready && (
          <div className="notice">
            <p className="t-h3" style={{ marginBottom: 6 }}>
              Connect TMDB to load real movies
            </p>
            <p className="t-small mu">
              Copy <code>.env.example</code> to <code>.env.local</code>, paste your TMDB API Read Access Token into{" "}
              <code>TMDB_READ_TOKEN</code>, then restart <code>npm run dev</code>.
            </p>
          </div>
        )}

        {trending.length > 0 && (
          <Rail title="Trending today">
            {trending.slice(0, 16).map((m, i) => (
              <TitleCard key={m.id} item={m} priority={i < 4} />
            ))}
          </Rail>
        )}

        <AdSlot w={728} h={90} label="728×90 leaderboard" className="desktop-only" />

        {rails.map(({ platform: p, items }) =>
          items.length > 0 ? (
            <Rail key={p.slug} title={`New on ${p.name}`} moreHref={`/platform/${p.slug}`}>
              {items.map((t) => (
                <TitleCard key={`${"title" in t ? "m" : "t"}${t.id}`} item={t} providers={[p.name]} />
              ))}
            </Rail>
          ) : null,
        )}

        {indian.length > 0 && (
          <Rail title="Popular Indian movies">
            {indian.slice(0, 16).map((m) => (
              <TitleCard key={m.id} item={m} />
            ))}
          </Rail>
        )}

        <section>
          <div className="sec-h">
            <h2 className="t-h2">Browse by language</h2>
          </div>
          <div className="row wrap-items" style={{ gap: 10 }}>
            {LANGS.map(([name]) => (
              <Link key={name} className="pill" href={`/language/${name!.toLowerCase()}`}>
                {name}
              </Link>
            ))}
          </div>
        </section>

        <section>
          <div className="sec-h">
            <h2 className="t-h2">Browse by genre</h2>
          </div>
          <div className="row wrap-items" style={{ gap: 10 }}>
            {GENRES.map((g) => (
              <Link key={g} className="pill" href={`/genre/${g.toLowerCase()}`}>
                {g}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
