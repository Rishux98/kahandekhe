"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { WatchItem } from "@/lib/watch-item";
import { useAuth } from "./AuthProvider";
import { BookmarkIcon } from "./icons";
import { useWatchlist } from "./WatchlistProvider";

/**
 * "Add to watchlist" on movie and TV pages. Signed out: links to log in and come back.
 * Signed in: adds or removes, and shows the current state.
 */
export function WatchlistButton({
  item,
  className = "btn btn-sec",
  short,
  iconSize = 18,
}: {
  item: WatchItem;
  className?: string;
  /** "Watchlist" instead of "Add to watchlist" (narrow spaces). */
  short?: boolean;
  iconSize?: number;
}) {
  const { user, loading: authLoading } = useAuth();
  const { has, toggle, loading } = useWatchlist();
  const path = usePathname();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const saved = has(item.kind, item.id);
  const addLabel = short ? "Watchlist" : "Add to watchlist";

  if (!authLoading && !user) {
    return (
      <Link className={className} href={`/login?next=${encodeURIComponent(path)}`}>
        <BookmarkIcon size={iconSize} />
        {addLabel}
      </Link>
    );
  }

  async function click() {
    setBusy(true);
    setFailed(false);
    try {
      await toggle(item);
    } catch (e) {
      console.error(e);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      className={saved ? `${className} saved` : className}
      onClick={click}
      disabled={busy || loading}
      aria-pressed={saved}
      title={failed ? "Couldn’t update your watchlist. Please try again." : undefined}
    >
      <BookmarkIcon size={iconSize} filled={saved} />
      {failed ? "Try again" : saved ? (short ? "Saved" : "In your watchlist") : addLabel}
    </button>
  );
}
