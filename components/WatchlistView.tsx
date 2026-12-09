"use client";

import Link from "next/link";
import { useState } from "react";
import { toTitleSummary, watchKey, type WatchItem } from "@/lib/watch-item";
import { useAuth } from "./AuthProvider";
import { BookmarkIcon } from "./icons";
import { TitleCard } from "./TitleCard";
import { useWatchlist } from "./WatchlistProvider";

type Filter = "all" | "movie" | "tv";

export function WatchlistView() {
  const { user, loading: authLoading, configured } = useAuth();
  const { items, loading, error, remove } = useWatchlist();
  const [filter, setFilter] = useState<Filter>("all");
  const [removing, setRemoving] = useState<string | null>(null);

  if (authLoading || (user && loading)) {
    return <div className="grid" aria-busy="true" style={{ minHeight: 300 }} />;
  }

  if (!configured || !user) {
    return (
      <div className="panel auth-card stack" style={{ gap: 14, textAlign: "center", margin: "0 auto" }}>
        <BookmarkIcon size={28} />
        <p className="t-body">Log in to save movies and shows, and find them here on any device.</p>
        <Link className="btn btn-pri btn-full" href="/login?next=/watchlist">
          Log in
        </Link>
      </div>
    );
  }

  if (error) return <div className="notice">{error}</div>;

  if (items.length === 0) {
    return (
      <div className="wtw-empty stack" style={{ gap: 10 }}>
        <p>Your watchlist is empty. Tap “Add to watchlist” on any movie or show to save it here.</p>
        <p>
          Need ideas? Try <Link href="/new-on-ott">what’s new on OTT</Link> or <Link href="/movies">popular movies</Link>.
        </p>
      </div>
    );
  }

  const counts = { all: items.length, movie: items.filter((i) => i.kind === "movie").length, tv: items.filter((i) => i.kind === "tv").length };
  const shown = filter === "all" ? items : items.filter((i) => i.kind === filter);

  async function drop(i: WatchItem) {
    const key = watchKey(i.kind, i.id);
    setRemoving(key);
    try {
      await remove(i.kind, i.id);
    } catch (e) {
      console.error(e);
    } finally {
      setRemoving(null);
    }
  }

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="season-tabs" role="group" aria-label="Show">
        {(
          [
            ["all", "All"],
            ["movie", "Movies"],
            ["tv", "TV shows"],
          ] as const
        ).map(([f, label]) => (
          <button key={f} type="button" className="pill sm" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {label} ({counts[f]})
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="wtw-empty">Nothing here yet.</div>
      ) : (
        <div className="grid">
          {shown.map((i) => {
            const key = watchKey(i.kind, i.id);
            return (
              <div key={key} className="stack" style={{ gap: 6 }}>
                <TitleCard item={toTitleSummary(i)} fluid />
                <button
                  type="button"
                  className="linkish t-small"
                  style={{ alignSelf: "flex-start" }}
                  onClick={() => drop(i)}
                  disabled={removing === key}
                  aria-label={`Remove ${i.title} from your watchlist`}
                >
                  {removing === key ? "Removing…" : "Remove"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
