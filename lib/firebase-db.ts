"use client";

import { getFirestore, type Firestore } from "firebase/firestore";
import { firebaseApp } from "./firebase";

/**
 * Firestore (the watchlist), kept apart from lib/firebase.ts so pages that only
 * need sign-in never download it. Imported lazily, for signed-in visitors only.
 */
let db: Firestore | null = null;
export function firebaseDb(): Firestore {
  db ??= getFirestore(firebaseApp());
  return db;
}
