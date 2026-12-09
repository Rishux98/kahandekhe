"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { NAV } from "@/lib/nav";
import { CloseIcon, MenuIcon } from "./icons";

/** Header menu for widths where the nav links don't fit (below 1240px, phones included). */
export function MenuButton() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  // Close on Escape (focus back to the button) or a click outside.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <div className="menu" ref={wrap}>
      <button
        ref={button}
        type="button"
        className="icon-btn"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <CloseIcon /> : <MenuIcon />}
      </button>
      <nav id={id} className="menu-panel" aria-label="Menu" hidden={!open}>
        {NAV.map((n) => {
          const on = path.startsWith(n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              className={on ? "on" : undefined}
              aria-current={on ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {n.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
