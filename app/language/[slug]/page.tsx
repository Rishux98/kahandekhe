import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { AdSlot } from "@/components/AdSlot";
import { Rail, TitleCard } from "@/components/TitleCard";
import { newestFirst } from "@/lib/format";
import { featuredLanguages, findLanguage } from "@/lib/languages";
import { getLanguageTitles, orEmpty } from "@/lib/tmdb";
import type { TitleSummary } from "@/lib/types";

export const revalidate = 10800; // 3 hours, like the other lists

// No pages are pre-built; each language page is built on its first visit, then cached.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

const load = cache(async (slug: string) => {
  const lang = await findLanguage(slug).catch((e) => {
    console.error(e);
    return null;
  });
  if (!lang) notFound();
  return lang;
});

/** The page's lists; shared by generateMetadata and the page (fetches are cached, so this costs nothing extra). */
const loadSections = cache(async (code: string, name: string) => {
  const [newMovies, newTv, popMovies, popTv, topMovies] = await Promise.all([
    orEmpty(getLanguageTitles("movie", code, "new")),
    orEmpty(getLanguageTitles("tv", code, "new")),
    orEmpty(getLanguageTitles("movie", code, "popular")),
    orEmpty(getLanguageTitles("tv", code, "popular")),
    orEmpty(getLanguageTitles("movie", code, "top")),
  ]);
  const sections: { title: string; items: TitleSummary[] }[] = [
    { title: `New on OTT in ${name}`, items: newestFirst([...newMovies, ...newTv]).slice(0, 20) },
    { title: `Popular ${name} movies`, items: popMovies },
    { title: `Popular ${name} web series`, items: popTv },
    { title: `Best-rated ${name} movies`, items: topMovies },
  ];
  return sections;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const l = await load(slug);
  const empty = (await loadSections(l.code, l.name)).every((s) => s.items.length === 0);
  return {
    // A language with nothing to watch in India would be an empty page: keep it out of Google.
    robots: empty ? { index: false, follow: true } : undefined,
    title: `${l.name} movies & web series on OTT — where to watch in India`,
    description: `New and popular ${l.name} movies and web series streaming in India on Netflix, Prime Video, JioHotstar, Zee5 and more, plus the best-rated ${l.name} films and where to watch them.`,
    alternates: { canonical: `/language/${l.slug}` },
  };
}

export default async function LanguagePage({ params }: Props) {
  const { slug } = await params;
  const l = await load(slug);
  // Other spellings ("bangla", "oriya") go to the one canonical page.
  if (l.alias) permanentRedirect(`/language/${l.slug}`);

  const sections = await loadSections(l.code, l.name);
  const empty = sections.every((s) => s.items.length === 0);
  const others = featuredLanguages().filter((o) => o.code !== l.code);

  return (
    <main className="wrap stack" style={{ gap: 48 }}>
      <header className="page-head">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">{l.name}</span>
        </nav>
        <h1 className="t-h1">{l.name} movies &amp; web series on OTT</h1>
        <p className="t-body mu" style={{ maxWidth: 680 }}>
          What’s new, what’s popular and what’s best in {l.name} — and where to watch each one in India.
        </p>
      </header>

      {empty && <div className="wtw-empty">We couldn’t find {l.name} titles to watch in India right now. Try another language below.</div>}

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

      <section>
        <div className="sec-h">
          <h2 className="t-h2">Other languages</h2>
        </div>
        <div className="row wrap-items" style={{ gap: 10 }}>
          {others.map((o) => (
            <Link key={o.code} className="pill" href={`/language/${o.slug}`}>
              {o.name}
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
