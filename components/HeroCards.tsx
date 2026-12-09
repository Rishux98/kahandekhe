import Image from "next/image";
import Link from "next/link";
import { titleDate, titleHref, titleName } from "@/lib/format";
import type { Platform } from "@/lib/platforms";
import { img } from "@/lib/tmdb";
import type { TitleSummary } from "@/lib/types";
import { PlatformLogo } from "./PlatformTile";

export type HeroCard = { item: TitleSummary; platform: Pick<Platform, "name" | "logo"> | null };

/**
 * Home hero: three fanned posters that flip in turn to show where each one streams.
 * Pure CSS (no client JS). Reduced-motion users get no auto-flip, only flip on hover/focus.
 */
export function HeroCards({ cards }: { cards: HeroCard[] }) {
  if (cards.length < 3) return null;
  return (
    <div className="hcards" aria-label="Now streaming">
      {cards.slice(0, 3).map(({ item, platform }, i) => {
        const name = titleName(item);
        const year = titleDate(item)?.slice(0, 4);
        return (
          <Link key={`${item.id}-${i}`} href={titleHref(item)} className={`hcard hcard-${i + 1}`} aria-label={platform ? `${name}, streaming on ${platform.name}` : name}>
            <span className="hcard-in">
              <span className="hcard-face hcard-front">
                <Image src={img(item.poster_path, "w342")!} alt="" fill sizes="220px" priority={i === 1} />
              </span>
              <span className="hcard-face hcard-back">
                <span className="hcard-cap">{platform ? "Now streaming on" : "Trending in India"}</span>
                {platform && (
                  <span className="hcard-plat">
                    <PlatformLogo platform={platform} large />
                    <b>{platform.name}</b>
                  </span>
                )}
                <span className="hcard-title">{name}</span>
                {year && <span className="hcard-year">{year}</span>}
              </span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
