import { useCallback, useEffect, useMemo, useState } from "react";
import ThemeContext, {
  THEME_DARK,
  THEME_LIGHT,
  THEME_STORAGE_KEY,
  getSystemTheme,
  isValidTheme,
  persistTheme,
  readStoredTheme,
} from "./ThemeContext";

const THEME_COLORS = {
  [THEME_LIGHT]: "#776654",
  [THEME_DARK]: "#0f1115",
};

/**
 * Applies the theme to <html> so every CSS variable and Tailwind utility
 * switches instantly. Also keeps the browser chrome (`color-scheme` and the
 * `theme-color` meta tag) in sync with the active theme.
 */
function applyTheme(theme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const isDark = theme === THEME_DARK;

  root.classList.toggle("dark", isDark);
  root.style.colorScheme = theme;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", THEME_COLORS[theme] || THEME_COLORS[THEME_LIGHT]);
  }
}

/**
 * Centralised theme provider for the whole application (storefront + admin).
 *
 * Resolution order:
 *   1. The customer's saved choice in localStorage (`laptopzone-theme`).
 *   2. The operating system preference on a first visit.
 *
 * The saved choice is written only when the customer toggles the theme, so a
 * first-time visitor keeps following OS changes until they pick a theme.
 */
export default function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(
    () => readStoredTheme() || getSystemTheme(),
  );

  // Apply to the DOM immediately whenever the theme changes (and on mount so
  // the app also works when the pre-paint script did not run).
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const setThemePreference = useCallback((next) => {
    if (!isValidTheme(next)) return;
    persistTheme(next);
    setTheme(next);
  }, []);

  const toggleTheme = useCallback(() => {
    const next = theme === THEME_DARK ? THEME_LIGHT : THEME_DARK;
    persistTheme(next);
    setTheme(next);
  }, [theme]);

  // Follow live OS preference changes until the customer makes a choice.
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return undefined;
    }

    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (event) => {
      if (readStoredTheme()) return;
      setTheme(event.matches ? THEME_DARK : THEME_LIGHT);
    };

    query.addEventListener?.("change", handleChange);
    return () => query.removeEventListener?.("change", handleChange);
  }, []);

  // Keep multiple open tabs in sync when one of them switches theme.
  useEffect(() => {
    function handleStorage(event) {
      if (event.key !== THEME_STORAGE_KEY) return;
      if (isValidTheme(event.newValue)) {
        setTheme(event.newValue);
      } else if (event.newValue === null) {
        setTheme(getSystemTheme());
      }
    }

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const value = useMemo(
    () => ({ theme, isDark: theme === THEME_DARK, setTheme: setThemePreference, toggleTheme }),
    [theme, setThemePreference, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
