import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SearchIcon } from "@/components/icons";
import { TitleCard } from "@/components/TitleCard";
import { initials, personHref } from "@/lib/format";
import { img, searchMulti } from "@/lib/tmdb";
import type { PersonSummary, TitleSummary } from "@/lib/types";

type Props = { searchParams: Promise<{ q?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  // Search result pages shouldn't be indexed; movie pages should.
  return { title: q ? `Search: ${q}` : "Search", robots: { index: false, follow: true } };
}

export default async function SearchPage({ searchParams }: Props) {
  const { q = "" } = await searchParams;
  const query = q.trim().slice(0, 100);

  // Movies and shows stay mixed, in TMDB's relevance order.
  let titles: TitleSummary[] = [];
  let people: PersonSummary[] = [];
  let failed = false;
  if (query) {
    try {
      const res = await searchMulti(query);
      titles = res.results.filter((r): r is Extract<typeof r, { media_type: "movie" | "tv" }> => r.media_type === "movie" || r.media_type === "tv");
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

      {query && !failed && titles.length === 0 && people.length === 0 && (
        <div className="wtw-empty">
          Nothing found for “{query}”. Check the spelling, or try the English title (e.g. “Kalki 2898 AD”).
        </div>
      )}

      {titles.length > 0 && (
        <section>
          <div className="sec-h">
            <h2 className="t-h2">Movies &amp; TV shows</h2>
          </div>
          <div className="grid">
            {titles.map((t) => (
              <TitleCard key={`${"title" in t ? "m" : "t"}${t.id}`} item={t} fluid />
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
                <Link key={p.id} href={personHref(p)}>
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
