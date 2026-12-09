"use client";

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { firebaseConfig as config, firebaseConfigured } from "./firebase-config";

/**
 * Firebase runs in the browser only (sign-in now, the watchlist in Firestore next),
 * so every page stays static and cached. Pages that don't need Firebase straight away
 * import this module lazily (see AuthProvider), so it isn't in every page's first load.
 */
export { firebaseConfigured };

export function firebaseApp(): FirebaseApp {
  if (!firebaseConfigured) throw new Error("Firebase is not configured. Add the NEXT_PUBLIC_FIREBASE_* values to .env.local.");
  return getApps().length ? getApp() : initializeApp(config);
}

let auth: Auth | null = null;
export function firebaseAuth(): Auth {
  auth ??= getAuth(firebaseApp());
  return auth;
}

