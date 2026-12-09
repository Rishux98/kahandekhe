import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap stack" style={{ gap: 16, padding: "96px var(--pad)", alignItems: "flex-start" }}>
      <p className="t-cap">404</p>
      <h1 className="t-h1">Yeh page kahin nahi mila</h1>
      <p className="t-body mu" style={{ maxWidth: 560 }}>
        This page doesn’t exist yet, or the link is wrong. Try searching for the movie instead.
      </p>
      <div className="row" style={{ gap: 10 }}>
        <Link className="btn btn-pri" href="/search">
          Search movies
        </Link>
        <Link className="btn btn-sec" href="/">
          Go home
        </Link>
      </div>
    </main>
  );
}
