"use client";

import { useSyncExternalStore } from "react";
import { THEME_KEY } from "@/lib/theme-script";

/**
 * Light / dark theme. The resolved theme lives on <html data-theme="light|dark">, which the CSS
 * variables and Tailwind's `dark:` variant read. A visitor's explicit choice is kept in
 * localStorage; without one the site follows the device setting and keeps following it.
 */
export type Theme = "light" | "dark";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

function read(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

/** The theme in effect right now. Renders as "light" on the server, then corrects on the client. */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, read, () => "light");
}

/** Pick a theme and remember it in this browser. */
export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Private mode or storage disabled: the choice still applies to this page view.
  }
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
}
