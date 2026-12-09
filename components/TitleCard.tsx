import Image from "next/image";
import Link from "next/link";
import { img } from "@/lib/tmdb";
import { languageName, movieHref, year } from "@/lib/format";
import type { MovieSummary } from "@/lib/types";
import { StarIcon } from "./icons";
import { ProviderChip } from "./ProviderChip";

export function TitleCard({
  movie,
  width = 180,
  providers = [],
  priority,
  fluid,
}: {
  movie: MovieSummary;
  width?: number;
  /** Fill the grid cell instead of a fixed width. */
  fluid?: boolean;
  providers?: string[];
  priority?: boolean;
}) {
  const poster = img(movie.poster_path, "w342");
  return (
    <Link className="card" href={movieHref(movie)} style={fluid ? undefined : { width }}>
      <div className="poster">
        {poster ? (
          <Image src={poster} alt="" fill sizes={fluid ? "(max-width: 720px) 45vw, 200px" : `${width}px`} priority={priority} />
        ) : (
          <span className="pt" aria-hidden="true">
            {movie.title}
          </span>
        )}
        {movie.vote_average > 0 && (
          <span className="rate">
            <StarIcon size={11} />
            {movie.vote_average.toFixed(1)}
          </span>
        )}
      </div>
      <span className="ct ell">{movie.title}</span>
      <span className="cm">
        {[year(movie.release_date), "Movie", languageName(movie.original_language)].filter(Boolean).join(" · ")}
      </span>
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
