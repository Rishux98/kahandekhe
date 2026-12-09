"use client";

import { useState } from "react";

/**
 * On mobile, hides its content behind a button. On desktop it's always open.
 * The content is always in the HTML, so search engines still see it.
 */
export function ShowMore({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {!open && (
        <button className="btn btn-ghost btn-full showmore-btn" style={{ color: "var(--ac-ink)" }} onClick={() => setOpen(true)}>
          {label}
        </button>
      )}
      <div className="showmore-body" data-open={open || undefined} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {children}
      </div>
    </>
  );
}
