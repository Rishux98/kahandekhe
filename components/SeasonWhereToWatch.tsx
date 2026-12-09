"use client";

import { useState } from "react";
import type { RegionProviders } from "@/lib/types";
import { WhereToWatch } from "./WhereToWatch";

export type SeasonOffer = { number: number; name: string; region: RegionProviders | undefined };

/**
 * Where to watch a show, with a picker to see one season's availability
 * (older seasons sometimes sit on a different platform, or only to buy).
 * "All seasons" is the default, so the server-rendered HTML has the full answer.
 */
export function SeasonWhereToWatch({
  title,
  region,
  seasons,
}: {
  title: string;
  region: RegionProviders | undefined;
  seasons: SeasonOffer[];
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const season = seasons.find((s) => s.number === picked);

  return (
    <div className="stack" style={{ gap: 12 }}>
      {seasons.length > 1 && (
        <div className="season-tabs" role="group" aria-label="Show availability for">
          <button type="button" className="pill sm" aria-pressed={picked === null} onClick={() => setPicked(null)}>
            All seasons
          </button>
          {seasons.map((s) => (
            <button
              key={s.number}
              type="button"
              className="pill sm"
              aria-pressed={picked === s.number}
              onClick={() => setPicked(s.number)}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}
      <WhereToWatch
        key={picked ?? "all"}
        kind="tv"
        title={title}
        region={season ? season.region : region}
        heading={season ? `Where to watch ${title} ${season.name} in India` : undefined}
      />
    </div>
  );
}
