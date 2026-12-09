import Link from "next/link";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { BookmarkIcon, SearchIcon, UserIcon } from "./icons";

const NAV = [
  { href: "/movies", label: "Movies" },
  { href: "/tv", label: "TV Shows" },
  { href: "/platforms", label: "Platforms" },
  { href: "/new-on-ott", label: "New on OTT" },
  { href: "/coming-to-ott", label: "Coming to OTT" },
];

export function Header() {
  return (
    <header className="hdr">
      <Logo />
      {/* Plain GET form: works without JavaScript and is crawlable. Autocomplete comes later. */}
      <form className="search" role="search" action="/search">
        <label className="sr" htmlFor="q">
          Search movies and shows
        </label>
        <SearchIcon size={18} />
        <input id="q" name="q" type="search" placeholder="Search movies, shows, people…" autoComplete="off" />
      </form>
      <nav className="nav" aria-label="Main">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href}>
            {n.label}
          </Link>
        ))}
      </nav>
      <div className="row" style={{ gap: 6, marginLeft: "auto" }}>
        <Link className="icon-btn mobile-only" href="/search" aria-label="Search">
          <SearchIcon />
        </Link>
        <ThemeToggle />
        <Link className="icon-btn hide-sm" href="/watchlist" aria-label="Watchlist">
          <BookmarkIcon />
        </Link>
        <Link className="btn btn-sec hide-sm" href="/login">
          <UserIcon size={18} />
          Log in
        </Link>
      </div>
    </header>
  );
}
