import Link from "next/link";
import { AdSlot } from "@/components/AdSlot";
import { SearchIcon } from "@/components/icons";
import { Rail, TitleCard } from "@/components/TitleCard";
import { HOME_PLATFORMS } from "@/lib/providers";
import { getMoviesOnProvider, getPopularIndianMovies, getTrendingMovies, hasTmdbToken } from "@/lib/tmdb";
import type { MovieSummary } from "@/lib/types";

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

// A failing rail shouldn't take down the whole home page.
async function safe(p: Promise<{ results: MovieSummary[] }>) {
  try {
    return (await p).results;
  } catch (e) {
    console.error(e);
    return [];
  }
}

export default async function Home() {
  const ready = hasTmdbToken();
  const [trending, indian, ...platforms] = ready
    ? await Promise.all([
        safe(getTrendingMovies()),
        safe(getPopularIndianMovies()),
        ...HOME_PLATFORMS.map((p) => safe(getMoviesOnProvider(p.id))),
      ])
    : [[], []];

  return (
    <main>
      <section className="hero wrap">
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
              <TitleCard key={m.id} movie={m} priority={i < 4} />
            ))}
          </Rail>
        )}

        <AdSlot w={728} h={90} label="728×90 leaderboard" className="desktop-only" />

        {HOME_PLATFORMS.map((p, i) =>
          platforms[i] && platforms[i]!.length > 0 ? (
            <Rail key={p.id} title={`New on ${p.name}`} moreHref={`/platform/${p.name.toLowerCase().replace(/\s+/g, "-")}`}>
              {platforms[i]!.slice(0, 16).map((m) => (
                <TitleCard key={m.id} movie={m} providers={[p.name]} />
              ))}
            </Rail>
          ) : null,
        )}

        {indian.length > 0 && (
          <Rail title="Popular Indian movies">
            {indian.slice(0, 16).map((m) => (
              <TitleCard key={m.id} movie={m} />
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
