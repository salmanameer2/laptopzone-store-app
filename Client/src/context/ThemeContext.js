import { createContext } from "react";

/** localStorage key shared with the pre-paint script in index.html. */
export const THEME_STORAGE_KEY = "laptopzone-theme";

export const THEME_LIGHT = "light";
export const THEME_DARK = "dark";

export function isValidTheme(value) {
  return value === THEME_LIGHT || value === THEME_DARK;
}

/** Current operating-system colour preference (defaults to light). */
export function getSystemTheme() {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return THEME_LIGHT;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? THEME_DARK
    : THEME_LIGHT;
}

/** Reads the saved customer choice; returns null when unavailable/invalid. */
export function readStoredTheme() {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isValidTheme(value) ? value : null;
  } catch {
    // Storage can be blocked (private mode / sandboxed iframes).
    return null;
  }
}

/** Persists an explicit customer choice. */
export function persistTheme(theme) {
  if (!isValidTheme(theme)) return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage failures — the theme still applies for this session.
  }
}

const ThemeContext = createContext(null);

export default ThemeContext;
