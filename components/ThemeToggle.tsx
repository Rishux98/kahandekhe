"use client";

import { useEffect, useState } from "react";
import { MoonIcon, SunIcon } from "./icons";

/** Dark is the default. The choice is remembered in this browser only. */
export function ThemeToggle() {
  const [light, setLight] = useState(false);

  useEffect(() => {
    setLight(document.documentElement.classList.contains("light"));
  }, []);

  function toggle() {
    const next = !light;
    setLight(next);
    document.documentElement.classList.toggle("light", next);
    try {
      localStorage.setItem("kd-theme", next ? "light" : "dark");
    } catch {
      /* storage blocked: theme still switches for this visit */
    }
  }

  return (
    <button className="icon-btn" onClick={toggle} aria-label={light ? "Switch to dark theme" : "Switch to light theme"}>
      {light ? <MoonIcon /> : <SunIcon />}
    </button>
  );
}

/** Runs before paint so a light-theme visitor never sees a dark flash. */
export const themeScript = `try{if(localStorage.getItem("kd-theme")==="light")document.documentElement.classList.add("light")}catch(e){}`;
