"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "./AuthProvider";
import { BookmarkIcon } from "./icons";

const PROVIDER_NAMES: Record<string, string> = { "google.com": "Google", password: "Email & password" };

export function ProfileView() {
  const { user, loading, configured, signOut } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  if (loading) return <div className="panel auth-card" style={{ minHeight: 220 }} aria-busy="true" />;

  if (!configured || !user) {
    return (
      <div className="panel auth-card stack" style={{ gap: 14, textAlign: "center" }}>
        <h1 className="t-h2">Your profile</h1>
        <p className="t-body mu">Log in to see your profile and keep a watchlist across devices.</p>
        <Link className="btn btn-pri btn-full" href="/login?next=/profile">
          Log in
        </Link>
      </div>
    );
  }

  const name = user.displayName || user.email?.split("@")[0] || "there";
  const via = user.providerData.map((p) => PROVIDER_NAMES[p.providerId] ?? p.providerId).join(", ");
  const since = user.metadata.creationTime
    ? new Date(user.metadata.creationTime).toLocaleDateString("en-IN", { month: "long", year: "numeric" })
    : "";

  async function out() {
    setBusy(true);
    await signOut();
    router.replace("/");
  }

  return (
    <div className="panel auth-card stack" style={{ gap: 18 }}>
      <div className="row" style={{ gap: 14 }}>
        <span className="avatar" style={{ width: 56, height: 56 }} aria-hidden="true">
          {name[0]!.toUpperCase()}
        </span>
        <div className="stack" style={{ gap: 2, minWidth: 0 }}>
          <h1 className="t-h2 ell">Hi, {name}</h1>
          {user.email && <span className="mu t-small ell">{user.email}</span>}
        </div>
      </div>

      <dl className="facts" style={{ margin: 0 }}>
        {via && (
          <div>
            <dt>Signed in with</dt>
            <dd>{via}</dd>
          </div>
        )}
        {since && (
          <div>
            <dt>Member since</dt>
            <dd>{since}</dd>
          </div>
        )}
      </dl>

      <Link className="btn btn-sec btn-full" href="/watchlist">
        <BookmarkIcon size={18} />
        Your watchlist
      </Link>
      <button type="button" className="btn btn-ghost btn-full" onClick={out} disabled={busy}>
        {busy ? "Logging out…" : "Log out"}
      </button>
    </div>
  );
}
