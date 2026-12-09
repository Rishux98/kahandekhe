import Image from "next/image";
import Link from "next/link";
import { img } from "@/lib/images";
import { isTv, languageName, titleDate, titleHref, titleName, year } from "@/lib/format";
import type { TitleSummary } from "@/lib/types";
import { StarIcon } from "./icons";
import { ProviderChip } from "./ProviderChip";

/** Poster card for a movie or a TV show. */
export function TitleCard({
  item,
  width = 180,
  providers = [],
  priority,
  fluid,
  caption,
}: {
  item: TitleSummary;
  /** Extra highlighted line under the title, e.g. "On OTT from 23 Dec". */
  caption?: string;
  width?: number;
  /** Fill the grid cell instead of a fixed width. */
  fluid?: boolean;
  providers?: string[];
  priority?: boolean;
}) {
  const poster = img(item.poster_path, "w342");
  const name = titleName(item);
  return (
    <Link className="card" href={titleHref(item)} style={fluid ? undefined : { width }}>
      <div className="poster">
        {poster ? (
          <Image src={poster} alt="" fill sizes={fluid ? "(max-width: 720px) 45vw, 200px" : `${width}px`} priority={priority} />
        ) : (
          <span className="pt" aria-hidden="true">
            {name}
          </span>
        )}
        {item.vote_average > 0 && (
          <span className="rate">
            <StarIcon size={11} />
            {item.vote_average.toFixed(1)}
          </span>
        )}
      </div>
      <span className="ct ell">{name}</span>
      <span className="cm">
        {[year(titleDate(item)), isTv(item) ? "TV" : "Movie", languageName(item.original_language)].filter(Boolean).join(" · ")}
      </span>
      {caption && <span className="cc">{caption}</span>}
      {providers.length > 0 && (
        <span className="cp">
          {providers.slice(0, 2).map((p) => (
            <ProviderChip key={p} name={p} />
          ))}
        </span>
      )}
    </Link>
  );
}

export function Rail({ title, moreHref, children }: { title: string; moreHref?: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="sec-h">
        <h2 className="t-h2">{title}</h2>
        {moreHref && (
          <Link className="more" href={moreHref}>
            See all
          </Link>
        )}
      </div>
      <div className="rail">{children}</div>
    </section>
  );
}
