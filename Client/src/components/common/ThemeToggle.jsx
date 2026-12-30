import { Moon, Sun } from "lucide-react";
import useTheme from "../../hooks/useTheme";

/**
 * Minimal theme switch: shows a sun while Light Mode is active and a moon
 * while Dark Mode is active. The caller supplies the surface styling (header
 * glass button, admin toolbar button, etc.) through `className`.
 */
export default function ThemeToggle({ className = "", ...rest }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";
  const Icon = isDark ? Moon : Sun;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      data-theme-toggle
      className={`icon-btn ${className}`}
      {...rest}
    >
      <Icon
        key={theme}
        className="size-[19px] animate-fade-in"
        strokeWidth={1.9}
        aria-hidden="true"
      />
    </button>
  );
}
