"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";
import { UserIcon } from "./icons";

/** Header: "Log in" when signed out, the user's initial (links to /profile) when signed in. */
export function AccountButton() {
  const { user, loading } = useAuth();

  // Same size as the button, so the header doesn't jump while Firebase checks.
  if (loading) return <span className="btn btn-sec hide-sm" aria-hidden="true" style={{ visibility: "hidden" }}>Log in</span>;

  if (user) {
    const label = user.displayName || user.email || "Account";
    return (
      <Link className="icon-btn hide-sm acct" href="/profile" aria-label={`Your profile (${label})`} title={label}>
        {label.trim()[0]?.toUpperCase() ?? <UserIcon />}
      </Link>
    );
  }

  return (
    <Link className="btn btn-sec hide-sm" href="/login">
      <UserIcon size={18} />
      Log in
    </Link>
  );
}
