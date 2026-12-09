import Image from "next/image";
import { img } from "@/lib/tmdb";

const TILES = 60;

/**
 * Home hero background: a tilted wall of posters, washed over with the page colour so the
 * headline and search stay readable (works in both themes). Decorative only.
 */
export function HeroWall({ posters }: { posters: string[] }) {
  if (posters.length < 12) return null;
  // Repeat the list if there aren't enough posters to fill the wall.
  const tiles = Array.from({ length: TILES }, (_, i) => posters[i % posters.length]);
  return (
    <div className="hwall" aria-hidden="true">
      <div className="hwall-grid">
        {tiles.map((p, i) => (
          <span key={i} className="hwall-tile">
            <Image src={img(p, "w185")!} alt="" fill sizes="150px" loading="lazy" fetchPriority="low" />
          </span>
        ))}
      </div>
    </div>
  );
}
