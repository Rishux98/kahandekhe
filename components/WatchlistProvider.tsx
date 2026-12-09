"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { addToWatchlist, listenToWatchlist, removeFromWatchlist, watchKey, type WatchItem } from "@/lib/watchlist";
import { useAuth } from "./AuthProvider";

type WatchlistState = {
  items: WatchItem[];
  /** True until the signed-in user's list has loaded. */
  loading: boolean;
  /** Set if Firestore refused or failed (e.g. database not created, rules not published). */
  error: string;
  has: (kind: WatchItem["kind"], id: number) => boolean;
  /** Adds or removes; resolves to the new state. Throws if not signed in or the write fails. */
  toggle: (item: WatchItem) => Promise<boolean>;
  remove: (kind: WatchItem["kind"], id: number) => Promise<void>;
};

const WatchlistContext = createContext<WatchlistState | null>(null);

export function useWatchlist() {
  const ctx = useContext(WatchlistContext);
  if (!ctx) throw new Error("useWatchlist must be used inside <WatchlistProvider>");
  return ctx;
}

/**
 * One live Firestore listener for the signed-in user's watchlist, shared by every
 * "Add to watchlist" button and the /watchlist page. Signed-out visitors never load Firestore.
 */
export function WatchlistProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const uid = user?.uid ?? null;
  const [items, setItems] = useState<WatchItem[]>([]);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setItems([]);
    setError("");
    setLoadedFor(null);
    if (!uid) return;
    let stop = () => {};
    let cancelled = false;
    listenToWatchlist(
      uid,
      (list) => {
        setItems(list);
        setLoadedFor(uid);
      },
      (e) => {
        console.error(e);
        setError("Your watchlist couldn’t be loaded. Please try again later.");
        setLoadedFor(uid);
      },
    )
      .then((unsubscribe) => {
        if (cancelled) unsubscribe();
        else stop = unsubscribe;
      })
      .catch((e) => {
        console.error(e);
        setError("Your watchlist couldn’t be loaded. Please try again later.");
        setLoadedFor(uid);
      });
    return () => {
      cancelled = true;
      stop();
    };
  }, [uid]);

  const keys = useMemo(() => new Set(items.map((i) => watchKey(i.kind, i.id))), [items]);
  const has = useCallback((kind: WatchItem["kind"], id: number) => keys.has(watchKey(kind, id)), [keys]);

  const remove = useCallback(
    async (kind: WatchItem["kind"], id: number) => {
      if (!uid) throw new Error("Not signed in");
      await removeFromWatchlist(uid, kind, id);
    },
    [uid],
  );

  const toggle = useCallback(
    async (item: WatchItem) => {
      if (!uid) throw new Error("Not signed in");
      if (keys.has(watchKey(item.kind, item.id))) {
        await removeFromWatchlist(uid, item.kind, item.id);
        return false;
      }
      await addToWatchlist(uid, item);
      return true;
    },
    [uid, keys],
  );

  const loading = authLoading || (uid !== null && loadedFor !== uid);

  return (
    <WatchlistContext.Provider value={{ items, loading, error, has, toggle, remove }}>{children}</WatchlistContext.Provider>
  );
}
