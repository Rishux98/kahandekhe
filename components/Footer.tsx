import Link from "next/link";
import { Logo } from "./Logo";

const COLS = [
  { title: "KahanDekhe", links: [["About", "/about"], ["Privacy Policy", "/privacy"], ["Contact", "/contact"], ["Credits", "/credits"]] },
  { title: "Browse", links: [["Movies", "/movies"], ["TV Shows", "/tv"], ["New on OTT", "/new-on-ott"], ["Coming to OTT", "/coming-to-ott"]] },
  { title: "Platforms", links: [["Netflix", "/platform/netflix"], ["Prime Video", "/platform/prime-video"], ["JioHotstar", "/platform/jiohotstar"], ["Zee5", "/platform/zee5"], ["SonyLIV", "/platform/sonyliv"]] },
  { title: "Languages", links: [["Hindi", "/language/hindi"], ["Tamil", "/language/tamil"], ["Telugu", "/language/telugu"], ["Malayalam", "/language/malayalam"], ["Kannada", "/language/kannada"], ["Bengali", "/language/bengali"]] },
] as const;

export function Footer() {
  return (
    <footer className="foot">
      <div className="foot-grid">
        <div className="foot-col" style={{ gap: 14 }}>
          <Logo />
          <p className="mu" style={{ maxWidth: 300 }}>
            Kya dekhna hai? Kahan dekhe — sab ek jagah.
          </p>
        </div>
        {COLS.map((c) => (
          <div key={c.title} className="foot-col">
            <p className="t-cap">{c.title}</p>
            {c.links.map(([label, href]) => (
              <Link key={href} href={href}>
                {label}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <div className="hr" style={{ margin: "32px 0 24px" }} />
      {/* Attribution is required by the TMDB and JustWatch terms. Keep it on every page. */}
      <div className="row wrap-items" style={{ gap: 16, justifyContent: "space-between" }}>
        <p className="mu" style={{ fontSize: 13, maxWidth: 560 }}>
          Movie data and images from{" "}
          <a href="https://www.themoviedb.org" target="_blank" rel="noopener">
            TMDB
          </a>
          . This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability data provided
          by{" "}
          <a href="https://www.justwatch.com" target="_blank" rel="noopener">
            JustWatch
          </a>
          .
        </p>
        <p className="mu" style={{ fontSize: 13 }}>
          KahanDekhe does not host or stream any content. · © {new Date().getFullYear()} KahanDekhe
        </p>
      </div>
    </footer>
  );
}
