import type { Metadata } from "next";
import Link from "next/link";
import { AdSlot } from "@/components/AdSlot";
import { TitleCard } from "@/components/TitleCard";
import { getComingToOtt, type ComingToOtt, type Upcoming } from "@/lib/upcoming";

// Rebuilt every 3 hours, like the other lists (title lookups are cached 12 h in lib/tmdb.ts).
export const revalidate = 10800;

const EMPTY: ComingToOtt = { confirmed: [], newSeasons: [], premieres: [], expected: [] };

async function load(): Promise<ComingToOtt> {
  try {
    return await getComingToOtt();
  } catch (e) {
    console.error(e);
    return EMPTY;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Coming to OTT in India — upcoming movies & web series release dates",
    description:
      "OTT release dates for upcoming movies and web series in India: what's coming to Netflix, Prime Video, JioHotstar, Zee5, SonyLIV and more, new seasons, and films from theatres arriving soon.",
    alternates: { canonical: "/coming-to-ott" },
  };
}

/** "23 Dec", or "23 Dec 2027" when it isn't this year. */
function shortDate(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  const sameYear = d.getUTCFullYear() === new Date().getUTCFullYear();
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: sameYear ? undefined : "numeric", timeZone: "UTC" });
}

function Section({
  id,
  title,
  intro,
  rows,
  caption,
}: {
  id: string;
  title: string;
  intro: string;
  rows: Upcoming[];
  caption: (r: Upcoming) => string;
}) {
  if (rows.length === 0) return null;
  return (
    <section id={id} style={{ scrollMarginTop: 80 }}>
      <div className="sec-h">
        <h2 className="t-h2">{title}</h2>
      </div>
      <p className="t-small mu" style={{ margin: "-8px 0 16px", maxWidth: 680 }}>
        {intro}
      </p>
      <div className="grid">
        {rows.map((r) => (
          <TitleCard
            key={`${"title" in r.item ? "m" : "t"}${r.item.id}`}
            item={r.item}
            fluid
            caption={caption(r)}
            providers={r.platform ? [r.platform] : []}
          />
        ))}
      </div>
    </section>
  );
}

export default async function ComingToOttPage() {
  const data = await load();
  const nothing = Object.values(data).every((rows) => rows.length === 0);

  const sections = [
    {
      id: "release-dates",
      title: "Confirmed OTT release dates",
      intro: "Movies with an announced streaming date in India, soonest first.",
      rows: data.confirmed,
      caption: (r: Upcoming) => `On OTT from ${shortDate(r.date)}`,
    },
    {
      id: "new-seasons",
      title: "New seasons coming",
      intro: "New seasons of shows already streaming in India, by premiere date.",
      rows: data.newSeasons,
      caption: (r: Upcoming) => `Season ${r.season} · ${shortDate(r.date)}`,
    },
    {
      id: "new-series",
      title: "New Indian series premiering",
      intro: "Indian web series and shows starting soon. The platform is added once it’s confirmed.",
      rows: data.premieres,
      caption: (r: Upcoming) => `Premieres ${shortDate(r.date)}`,
    },
    {
      id: "from-theatres",
      title: "In theatres now, on OTT soon",
      intro:
        "Recent Indian films that aren’t streaming yet. No OTT date is announced — most arrive 4 to 8 weeks after their theatrical release.",
      rows: data.expected,
      caption: (r: Upcoming) => `In theatres since ${shortDate(r.date)}`,
    },
  ];
  const shown = sections.filter((s) => s.rows.length > 0);

  return (
    <main className="wrap stack" style={{ gap: 48 }}>
      <header className="page-head">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">Coming to OTT</span>
        </nav>
        <h1 className="t-h1">Coming to OTT</h1>
        <p className="t-body mu" style={{ maxWidth: 680 }}>
          Upcoming movies and web series on Netflix, Prime Video, JioHotstar and other platforms in India — with release
          dates where they’re announced.
        </p>
        {shown.length > 1 && (
          <div className="row wrap-items" style={{ gap: 8 }}>
            {shown.map((s) => (
              <a key={s.id} className="pill sm" href={`#${s.id}`}>
                {s.title} ({s.rows.length})
              </a>
            ))}
          </div>
        )}
      </header>

      {nothing && <div className="notice">Upcoming releases aren’t loading right now. Please try again in a minute.</div>}

      {shown.map((s, i) => (
        <div key={s.id} className="stack" style={{ gap: 48 }}>
          <Section {...s} />
          {i === 0 && <AdSlot w={728} h={90} label="728×90 leaderboard" className="desktop-only" />}
        </div>
      ))}

      <p className="t-small mu">
        Already streaming? See <Link href="/new-on-ott">what’s new on OTT</Link>.
      </p>
    </main>
  );
}
