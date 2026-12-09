"use client";

import type { User } from "firebase/auth";
import { createContext, useContext, useEffect, useState } from "react";
import { firebaseConfigured } from "@/lib/firebase-config";

type AuthState = {
  user: User | null;
  /** True until Firebase has said whether someone is signed in (avoids a "Log in" flash). */
  loading: boolean;
  configured: boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState>({ user: null, loading: false, configured: false, signOut: async () => {} });

/** Who is signed in, for any client component (header, login, profile, watchlist). */
export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(firebaseConfigured);

  useEffect(() => {
    if (!firebaseConfigured) return;
    // Firebase loads after the page is up, so it doesn't slow down the first paint.
    let stop = () => {};
    let cancelled = false;
    Promise.all([import("firebase/auth"), import("@/lib/firebase")]).then(([{ onAuthStateChanged }, { firebaseAuth }]) => {
      if (cancelled) return;
      stop = onAuthStateChanged(firebaseAuth(), (u) => {
        setUser(u);
        setLoading(false);
      });
    });
    return () => {
      cancelled = true;
      stop();
    };
  }, []);

  const signOut = async () => {
    if (!firebaseConfigured) return;
    const [{ signOut: fbSignOut }, { firebaseAuth }] = await Promise.all([import("firebase/auth"), import("@/lib/firebase")]);
    await fbSignOut(firebaseAuth());
  };

  return (
    <AuthContext.Provider value={{ user, loading, configured: firebaseConfigured, signOut }}>{children}</AuthContext.Provider>
  );
}
