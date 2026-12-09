"use client";

import { watchKey, type WatchItem } from "./watch-item";

export { toTitleSummary, toWatchItem, watchKey, type WatchItem } from "./watch-item";

// ---- Firestore (browser only; loaded on demand) ---------------------------

async function fs() {
  const [firestore, { firebaseDb }] = await Promise.all([import("firebase/firestore"), import("./firebase-db")]);
  return { ...firestore, db: firebaseDb() };
}

/** Live list for one user, newest first. Returns a function that stops listening. */
export async function listenToWatchlist(uid: string, onItems: (items: WatchItem[]) => void, onError: (e: Error) => void) {
  const { collection, onSnapshot, orderBy, query, db } = await fs();
  return onSnapshot(
    query(collection(db, "users", uid, "watchlist"), orderBy("addedAt", "desc")),
    (snap) =>
      onItems(
        snap.docs.map((d) => {
          const data = d.data({ serverTimestamps: "estimate" });
          return { ...(data as WatchItem), addedAt: data.addedAt?.toMillis?.() ?? Date.now() };
        }),
      ),
    onError,
  );
}

export async function addToWatchlist(uid: string, item: WatchItem) {
  const { doc, serverTimestamp, setDoc, db } = await fs();
  const { addedAt: _ignored, ...fields } = item;
  await setDoc(doc(db, "users", uid, "watchlist", watchKey(item.kind, item.id)), { ...fields, addedAt: serverTimestamp() });
}

export async function removeFromWatchlist(uid: string, kind: WatchItem["kind"], id: number) {
  const { deleteDoc, doc, db } = await fs();
  await deleteDoc(doc(db, "users", uid, "watchlist", watchKey(kind, id)));
}
