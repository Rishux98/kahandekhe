import type { Metadata } from "next";
import Link from "next/link";
import { AdSlot } from "@/components/AdSlot";
import { PlatformPills } from "@/components/PlatformTile";
import { Rail, TitleCard } from "@/components/TitleCard";
import { newestFirst } from "@/lib/format";
import { getFeaturedPlatforms, type Platform } from "@/lib/platforms";
import { getPlatformTitles, orEmpty } from "@/lib/tmdb";

export const revalidate = 10800; // 3 hours

async function platforms(): Promise<Platform[]> {
  try {
    return await getFeaturedPlatforms();
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const names = (await platforms()).map((p) => p.name);
  return {
    title: "New on OTT in India — latest movies & web series now streaming",
    description: `The latest movies and series that just arrived on ${names.slice(0, 5).join(", ")} and more, grouped by platform. Updated every few hours.`,
    alternates: { canonical: "/new-on-ott" },
  };
}

export default async function NewOnOttPage() {
  const list = await platforms();
  // Newest movies and newest series per platform, mixed and sorted by release date.
  const rails = await Promise.all(
    list.map(async (p) => {
      const [movies, tv] = await Promise.all([
        orEmpty(getPlatformTitles("movie", p.ids, "new")),
        orEmpty(getPlatformTitles("tv", p.ids, "new")),
      ]);
      return { platform: p, items: newestFirst([...movies, ...tv]).slice(0, 20) };
    }),
  );
  const shown = rails.filter((r) => r.items.length > 0);

  return (
    <main className="wrap stack" style={{ gap: 48 }}>
      <header className="page-head">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">New on OTT</span>
        </nav>
        <h1 className="t-h1">New on OTT</h1>
        <p className="t-body mu" style={{ maxWidth: 680 }}>
          The latest movies and series now streaming in India, platform by platform — newest release first.
        </p>
      </header>

      {shown.length === 0 && <div className="notice">New releases aren’t loading right now. Please try again in a minute.</div>}

      {shown.map((r, i) => (
        <div key={r.platform.slug} className="stack" style={{ gap: 48 }}>
          <Rail title={`New on ${r.platform.name}`} moreHref={`/platform/${r.platform.slug}`}>
            {r.items.map((t) => (
              <TitleCard key={`${"title" in t ? "m" : "t"}${t.id}`} item={t} providers={[r.platform.name]} />
            ))}
          </Rail>
          {i === 1 && <AdSlot w={728} h={90} label="728×90 leaderboard" className="desktop-only" />}
        </div>
      ))}

      {list.length > 0 && (
        <section>
          <div className="sec-h">
            <h2 className="t-h2">Browse a platform</h2>
          </div>
          <PlatformPills platforms={list} />
        </section>
      )}
    </main>
  );
}
