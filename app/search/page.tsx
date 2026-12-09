import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SearchIcon } from "@/components/icons";
import { TitleCard } from "@/components/TitleCard";
import { initials } from "@/lib/format";
import { img, searchMulti } from "@/lib/tmdb";
import type { MovieSummary, PersonSummary } from "@/lib/types";

type Props = { searchParams: Promise<{ q?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  // Search result pages shouldn't be indexed; movie pages should.
  return { title: q ? `Search: ${q}` : "Search", robots: { index: false, follow: true } };
}

export default async function SearchPage({ searchParams }: Props) {
  const { q = "" } = await searchParams;
  const query = q.trim().slice(0, 100);

  let movies: MovieSummary[] = [];
  let people: PersonSummary[] = [];
  let failed = false;
  if (query) {
    try {
      const res = await searchMulti(query);
      movies = res.results.filter((r): r is MovieSummary & { media_type: "movie" } => r.media_type === "movie");
      people = res.results.filter((r): r is PersonSummary & { media_type: "person" } => r.media_type === "person");
    } catch (e) {
      console.error(e);
      failed = true;
    }
  }

  return (
    <main className="wrap stack" style={{ gap: 32, paddingTop: 32 }}>
      <form className="hero-search" role="search" action="/search" style={{ maxWidth: "100%" }}>
        <SearchIcon size={22} />
        <label className="sr" htmlFor="sq">
          Search movies and shows
        </label>
        <input id="sq" name="q" type="search" defaultValue={query} placeholder="Search movies, shows, people…" autoFocus={!query} />
        <button className="btn btn-pri btn-lg" type="submit">
          <span>Search</span>
        </button>
      </form>

      {query && (
        <h1 className="t-h1">
          Results for “{query}”
        </h1>
      )}

      {failed && <div className="notice">Search isn’t working right now. Please try again in a minute.</div>}

      {query && !failed && movies.length === 0 && people.length === 0 && (
        <div className="wtw-empty">
          Nothing found for “{query}”. Check the spelling, or try the English title (e.g. “Kalki 2898 AD”).
        </div>
      )}

      {movies.length > 0 && (
        <section>
          <div className="sec-h">
            <h2 className="t-h2">Movies</h2>
          </div>
          <div className="grid">
            {movies.map((m) => (
              <TitleCard key={m.id} movie={m} fluid />
            ))}
          </div>
        </section>
      )}

      {people.length > 0 && (
        <section>
          <div className="sec-h">
            <h2 className="t-h2">People</h2>
          </div>
          <div className="rail cast" style={{ gap: 12 }}>
            {people.map((p) => {
              const photo = img(p.profile_path, "w185");
              return (
                <Link key={p.id} href={`/person/${p.id}`}>
                  <span className="avatar">{photo ? <Image src={photo} alt="" fill sizes="96px" /> : initials(p.name)}</span>
                  <span className="nm">{p.name}</span>
                  {p.known_for_department && <span className="rl">{p.known_for_department}</span>}
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}
