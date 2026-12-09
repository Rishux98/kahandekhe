import Link from "next/link";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { AccountButton } from "./AccountButton";
import { BookmarkIcon, SearchIcon } from "./icons";
import { MenuButton } from "./MenuButton";
import { NAV } from "@/lib/nav";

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
      <div className="row" style={{ gap: 6, marginLeft: "auto", flex: "none" }}>
        <Link className="icon-btn mobile-only" href="/search" aria-label="Search">
          <SearchIcon />
        </Link>
        <ThemeToggle />
        <Link className="icon-btn hide-sm" href="/watchlist" aria-label="Watchlist">
          <BookmarkIcon />
        </Link>
        <AccountButton />
        <MenuButton />
      </div>
    </header>
  );
}
