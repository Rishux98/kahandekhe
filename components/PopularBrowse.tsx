import Link from "next/link";
import { uniqueById } from "@/lib/format";
import { getFeaturedPlatforms } from "@/lib/platforms";
import { getPopularInIndia, orEmpty, type Kind } from "@/lib/tmdb";
import type { TitleSummary } from "@/lib/types";
import { AdSlot } from "./AdSlot";
import { PlatformPills } from "./PlatformTile";
import { TitleCard } from "./TitleCard";

const COPY = {
  movie: {
    crumb: "Movies",
    h1: "Popular movies to watch in India",
    intro: "The movies people are watching right now that you can stream, rent or buy in India. Tap one to see where.",
  },
  tv: {
    crumb: "TV Shows",
    h1: "Popular TV shows & web series in India",
    intro: "The series people are watching right now that you can stream in India. Tap one to see where, season by season.",
  },
} as const;

/** /movies and /tv: two pages of TMDB's most popular titles available in India. */
export async function PopularBrowse({ kind }: { kind: Kind }) {
  const [p1, p2, platforms] = await Promise.all([
    orEmpty<TitleSummary>(getPopularInIndia(kind, 1)),
    orEmpty<TitleSummary>(getPopularInIndia(kind, 2)),
    getFeaturedPlatforms().catch(() => []),
  ]);
  const items = uniqueById([...p1, ...p2]);
  const copy = COPY[kind];

  return (
    <main className="wrap stack" style={{ gap: 40 }}>
      <header className="page-head">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">{copy.crumb}</span>
        </nav>
        <h1 className="t-h1">{copy.h1}</h1>
        <p className="t-body mu" style={{ maxWidth: 680 }}>
          {copy.intro}
        </p>
      </header>

      {items.length === 0 ? (
        <div className="notice">This list isn’t loading right now. Please try again in a minute.</div>
      ) : (
        <section aria-label={copy.h1}>
          <div className="grid">
            {items.map((t, i) => (
              <TitleCard key={t.id} item={t} fluid priority={i < 6} />
            ))}
          </div>
        </section>
      )}

      <AdSlot w={728} h={90} label="728×90 leaderboard" className="desktop-only" />

      {platforms.length > 0 && (
        <section>
          <div className="sec-h">
            <h2 className="t-h2">Browse by platform</h2>
          </div>
          <PlatformPills platforms={platforms} />
        </section>
      )}
    </main>
  );
}
