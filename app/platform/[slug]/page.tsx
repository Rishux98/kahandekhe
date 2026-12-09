import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { AdSlot } from "@/components/AdSlot";
import { PlatformLogo, PlatformPills } from "@/components/PlatformTile";
import { Rail, TitleCard } from "@/components/TitleCard";
import { getFeaturedPlatforms, getPlatform } from "@/lib/platforms";
import { getPlatformTitles, orEmpty } from "@/lib/tmdb";
import type { TitleSummary } from "@/lib/types";

export const revalidate = 10800; // 3 hours, like the home rails

// No pages are pre-built; each platform page is built on its first visit, then cached.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

const load = cache(async (slug: string) => {
  const platform = await getPlatform(slug);
  if (!platform) notFound();
  return platform;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await load(slug);
  return {
    title: `New on ${p.name} in India — latest & popular movies and web series`,
    description: `What to watch on ${p.name} in India: the newest movies and series now streaming, plus the most popular titles on ${p.name} right now.`,
    alternates: { canonical: `/platform/${p.slug}` },
  };
}

export default async function PlatformPage({ params }: Props) {
  const { slug } = await params;
  const p = await load(slug);

  const [newMovies, newTv, popMovies, popTv, others] = await Promise.all([
    orEmpty(getPlatformTitles("movie", p.ids, "new")),
    orEmpty(getPlatformTitles("tv", p.ids, "new")),
    orEmpty(getPlatformTitles("movie", p.ids, "popular")),
    orEmpty(getPlatformTitles("tv", p.ids, "popular")),
    getFeaturedPlatforms().catch(() => []),
  ]);

  const sections: { title: string; items: TitleSummary[] }[] = [
    { title: `New movies on ${p.name}`, items: newMovies },
    { title: `New series on ${p.name}`, items: newTv },
    { title: `Popular movies on ${p.name}`, items: popMovies },
    { title: `Popular series on ${p.name}`, items: popTv },
  ];
  const empty = sections.every((s) => s.items.length === 0);

  return (
    <main className="wrap stack" style={{ gap: 48 }}>
      <header className="page-head">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">›</span>
          <Link href="/platforms">Platforms</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">{p.name}</span>
        </nav>
        <div className="row" style={{ gap: 16 }}>
          <PlatformLogo platform={p} large />
          <h1 className="t-h1">What to watch on {p.name} in India</h1>
        </div>
        <p className="t-body mu" style={{ maxWidth: 680 }}>
          The newest movies and series now on {p.name}, and what’s popular on it right now. Updated every few hours.
        </p>
      </header>

      {empty && (
        <div className="wtw-empty">
          We couldn’t find titles on {p.name} in India right now. Try another platform below.
        </div>
      )}

      {sections.map((s, i) =>
        s.items.length > 0 ? (
          <div key={s.title} className="stack" style={{ gap: 48 }}>
            <Rail title={s.title}>
              {s.items.slice(0, 20).map((t) => (
                <TitleCard key={t.id} item={t} />
              ))}
            </Rail>
            {i === 1 && <AdSlot w={728} h={90} label="728×90 leaderboard" className="desktop-only" />}
          </div>
        ) : null,
      )}

      <section>
        <div className="sec-h">
          <h2 className="t-h2">Other platforms</h2>
        </div>
        <PlatformPills platforms={others.filter((o) => o.slug !== p.slug)} />
      </section>
    </main>
  );
}
