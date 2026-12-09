"use client";

import { createContext, useContext, useState } from "react";
import type { RegionProviders } from "@/lib/types";
import { Trailer } from "./Trailer";
import { WhereToWatch } from "./WhereToWatch";

/** What the TV page knows about one aired season. */
export type SeasonOffer = {
  number: number;
  name: string;
  region: RegionProviders | undefined;
  /** YouTube key of this season's own trailer or teaser, if TMDB has one. */
  trailer: string | null;
};

type State = { seasons: SeasonOffer[]; picked: SeasonOffer | null; pick: (n: number | null) => void };

const SeasonContext = createContext<State | null>(null);

function useSeason() {
  const ctx = useContext(SeasonContext);
  if (!ctx) throw new Error("Season components must be inside <SeasonProvider>");
  return ctx;
}

/**
 * Holds the season picked on a TV page, so the picker, "where to watch" and the
 * trailer (which sit in different places on the page) all follow it.
 * Nothing is picked at first ("All seasons"), so the server-rendered HTML has the full answer.
 */
export function SeasonProvider({ seasons, children }: { seasons: SeasonOffer[]; children: React.ReactNode }) {
  const [number, setNumber] = useState<number | null>(null);
  const picked = seasons.find((s) => s.number === number) ?? null;
  return <SeasonContext.Provider value={{ seasons, picked, pick: setNumber }}>{children}</SeasonContext.Provider>;
}

export function SeasonPills() {
  const { seasons, picked, pick } = useSeason();
  if (seasons.length < 2) return null;
  return (
    <div className="season-tabs" role="group" aria-label="Show availability for">
      <button type="button" className="pill sm" aria-pressed={picked === null} onClick={() => pick(null)}>
        All seasons
      </button>
      {seasons.map((s) => (
        <button key={s.number} type="button" className="pill sm" aria-pressed={picked?.number === s.number} onClick={() => pick(s.number)}>
          {s.name}
        </button>
      ))}
    </div>
  );
}

/** Where to watch the whole show, or the picked season (older seasons can sit on a different platform). */
export function SeasonWhereToWatch({ title, region }: { title: string; region: RegionProviders | undefined }) {
  const { picked } = useSeason();
  return (
    <div className="stack" style={{ gap: 12 }}>
      <SeasonPills />
      <WhereToWatch
        key={picked?.number ?? "all"}
        kind="tv"
        title={title}
        region={picked ? picked.region : region}
        heading={picked ? `Where to watch ${title} ${picked.name} in India` : undefined}
      />
    </div>
  );
}

/**
 * The picked season's own trailer. Seasons without one fall back to the series
 * trailer, with a note so it's clear which one is playing.
 */
export function SeasonTrailer({ title, showTrailer }: { title: string; showTrailer: string | null }) {
  const { seasons, picked } = useSeason();
  // With no series trailer, "All seasons" shows the latest season's.
  const fallback = showTrailer ?? seasons.findLast((s) => s.trailer)?.trailer ?? null;
  const own = picked?.trailer ?? null;
  const key = own ?? fallback;
  if (!key) return null;

  return (
    <section id="trailer" className="stack" style={{ gap: 14, scrollMarginTop: 80 }}>
      <h2 className="t-h2">{own && picked ? `${picked.name} trailer` : "Trailer"}</h2>
      {picked && !own && (
        <p className="t-small mu">
          There’s no trailer for {picked.name} yet, so this is the series trailer.
        </p>
      )}
      <Trailer key={key} youtubeKey={key} title={own && picked ? `${title} ${picked.name}` : title} />
    </section>
  );
}
