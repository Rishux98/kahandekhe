import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { AdSlot } from "@/components/AdSlot";
import { Rail, TitleCard } from "@/components/TitleCard";
import { newestFirst } from "@/lib/format";
import { findGenre, getGenres, type GenrePage } from "@/lib/genres";
import { getGenreTitles, orEmpty } from "@/lib/tmdb";
import type { TitleSummary } from "@/lib/types";

export const revalidate = 10800; // 3 hours, like the other lists

// No pages are pre-built; each genre page is built on its first visit, then cached.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

const load = cache(async (slug: string) => {
  const genre = await findGenre(slug).catch((e) => {
    console.error(e);
    return null;
  });
  if (!genre) notFound();
  return genre;
});

/** The page's lists; shared by generateMetadata and the page (fetches are cached, so this costs nothing extra). */
const loadSections = cache(async (g: GenrePage) => {
  const none = Promise.resolve<TitleSummary[]>([]);
  const movies = g.movieIds.length > 0;
  const tv = g.tvIds.length > 0;
  const [newMovies, newTv, popMovies, popTv, indianMovies, topMovies] = await Promise.all([
    movies ? orEmpty<TitleSummary>(getGenreTitles("movie", g.movieIds, "new")) : none,
    tv ? orEmpty<TitleSummary>(getGenreTitles("tv", g.tvIds, "new")) : none,
    movies ? orEmpty<TitleSummary>(getGenreTitles("movie", g.movieIds, "popular")) : none,
    tv ? orEmpty<TitleSummary>(getGenreTitles("tv", g.tvIds, "popular")) : none,
    movies ? orEmpty<TitleSummary>(getGenreTitles("movie", g.movieIds, "popular", { indian: true })) : none,
    movies ? orEmpty<TitleSummary>(getGenreTitles("movie", g.movieIds, "top")) : none,
  ]);
  const sections: { title: string; items: TitleSummary[] }[] = [
    { title: `New ${g.name} on OTT`, items: newestFirst([...newMovies, ...newTv]).slice(0, 20) },
    { title: `Popular ${g.name} movies`, items: popMovies },
    { title: `Popular ${g.name} web series`, items: popTv },
    { title: `Popular Indian ${g.name} movies`, items: indianMovies },
    { title: `Best-rated ${g.name} movies`, items: topMovies },
  ];
  return sections;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const g = await load(slug);
  const empty = (await loadSections(g)).every((s) => s.items.length === 0);
  const what = g.movieIds.length && g.tvIds.length ? "movies & web series" : g.tvIds.length ? "web series & shows" : "movies";
  return {
    // A genre with nothing to watch in India would be an empty page: keep it out of Google.
    robots: empty ? { index: false, follow: true } : undefined,
    title: `${g.name} ${what} on OTT — where to watch in India`,
    description: `The best ${g.name.toLowerCase()} ${what} to watch in India — new on OTT, popular right now, Indian picks and top-rated — on Netflix, Prime Video, JioHotstar and more.`,
    alternates: { canonical: `/genre/${g.slug}` },
  };
}

export default async function GenreRoute({ params }: Props) {
  const { slug } = await params;
  const g = await load(slug);
  // Old id-style links (/genre/28-action) go to the one canonical page.
  if (g.alias) permanentRedirect(`/genre/${g.slug}`);

  const [sections, all] = await Promise.all([loadSections(g), getGenres().catch((): GenrePage[] => [])]);
  const empty = sections.every((s) => s.items.length === 0);
  const what = g.movieIds.length && g.tvIds.length ? "movies & web series" : g.tvIds.length ? "web series & shows" : "movies";

  return (
    <main className="wrap stack" style={{ gap: 48 }}>
      <header className="page-head">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">{g.name}</span>
        </nav>
        <h1 className="t-h1">
          {g.name} {what} on OTT
        </h1>
        <p className="t-body mu" style={{ maxWidth: 680 }}>
          New, popular and best-rated {g.name.toLowerCase()} {what} — and where to watch each one in India.
        </p>
      </header>

      {empty && <div className="wtw-empty">We couldn’t find {g.name.toLowerCase()} titles to watch in India right now. Try another genre below.</div>}

      {sections.map((s, i) =>
        s.items.length > 0 ? (
          <div key={s.title} className="stack" style={{ gap: 48 }}>
            <Rail title={s.title}>
              {s.items.slice(0, 20).map((t, j) => (
                <TitleCard key={`${"title" in t ? "m" : "t"}${t.id}`} item={t} priority={i === 0 && j < 4} />
              ))}
            </Rail>
            {i === 1 && <AdSlot w={728} h={90} label="728×90 leaderboard" className="desktop-only" />}
          </div>
        ) : null,
      )}

      {all.length > 0 && (
        <section>
          <div className="sec-h">
            <h2 className="t-h2">Other genres</h2>
          </div>
          <div className="row wrap-items" style={{ gap: 10 }}>
            {all
              .filter((o) => o.slug !== g.slug)
              .map((o) => (
                <Link key={o.slug} className="pill sm" href={`/genre/${o.slug}`}>
                  {o.name}
                </Link>
              ))}
          </div>
        </section>
      )}
    </main>
  );
}
