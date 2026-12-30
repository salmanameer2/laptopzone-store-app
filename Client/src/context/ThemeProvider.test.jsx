import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ThemeProvider from "./ThemeProvider";
import ThemeToggle from "../components/common/ThemeToggle";
import { THEME_STORAGE_KEY } from "./ThemeContext";

/** Controllable `prefers-color-scheme` stub for the provider. */
function mockSystemTheme(initialDark) {
  let matches = initialDark;
  const listeners = new Set();

  const query = {
    media: "(prefers-color-scheme: dark)",
    get matches() {
      return matches;
    },
    addEventListener(type, callback) {
      if (type === "change") listeners.add(callback);
    },
    removeEventListener(type, callback) {
      if (type === "change") listeners.delete(callback);
    },
  };

  window.matchMedia = vi.fn().mockReturnValue(query);

  return {
    setDark(value) {
      matches = value;
      listeners.forEach((callback) =>
        callback({ matches: value, media: query.media }),
      );
    },
  };
}

function renderToggle() {
  return render(
    <ThemeProvider>
      <ThemeToggle />
    </ThemeProvider>,
  );
}

function storedTheme() {
  return window.localStorage.getItem(THEME_STORAGE_KEY);
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.className = "";
  document.documentElement.style.colorScheme = "";
});

afterEach(() => {
  document.documentElement.className = "";
  document.documentElement.style.colorScheme = "";
  vi.restoreAllMocks();
});

describe("ThemeProvider", () => {
  it("uses the operating system dark preference on a first visit", () => {
    mockSystemTheme(true);
    renderToggle();

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(storedTheme()).toBeNull();
    expect(
      screen.getByRole("button", { name: "Switch to light mode" }),
    ).toBeTruthy();
    expect(
      document
        .querySelector("[data-theme-toggle] svg")
        .classList.contains("lucide-moon"),
    ).toBe(true);
  });

  it("uses light mode on a first visit when the OS prefers light", () => {
    mockSystemTheme(false);
    renderToggle();

    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe("light");
    expect(
      screen.getByRole("button", { name: "Switch to dark mode" }),
    ).toBeTruthy();
    expect(
      document
        .querySelector("[data-theme-toggle] svg")
        .classList.contains("lucide-sun"),
    ).toBe(true);
  });

  it("restores the saved theme on reopen, overriding the OS preference", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "dark");
    mockSystemTheme(false);
    const first = renderToggle();

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(
      screen.getByRole("button", { name: "Switch to light mode" }),
    ).toBeTruthy();
    first.unmount();

    window.localStorage.setItem(THEME_STORAGE_KEY, "light");
    mockSystemTheme(true);
    renderToggle();

    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(
      screen.getByRole("button", { name: "Switch to dark mode" }),
    ).toBeTruthy();
  });

  it("switches theme immediately, swaps the icon and persists the choice", () => {
    mockSystemTheme(false);
    renderToggle();

    fireEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(storedTheme()).toBe("dark");
    expect(
      screen.getByRole("button", { name: "Switch to light mode" }),
    ).toBeTruthy();
    expect(
      document
        .querySelector("[data-theme-toggle] svg")
        .classList.contains("lucide-moon"),
    ).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Switch to light mode" }));

    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe("light");
    expect(storedTheme()).toBe("light");
    expect(
      screen.getByRole("button", { name: "Switch to dark mode" }),
    ).toBeTruthy();
    expect(
      document
        .querySelector("[data-theme-toggle] svg")
        .classList.contains("lucide-sun"),
    ).toBe(true);
  });

  it("keeps the browser theme-color meta tag in sync", () => {
    const meta = document.createElement("meta");
    meta.setAttribute("name", "theme-color");
    meta.setAttribute("content", "#776654");
    document.head.appendChild(meta);

    try {
      mockSystemTheme(false);
      renderToggle();
      expect(meta.getAttribute("content")).toBe("#776654");

      fireEvent.click(
        screen.getByRole("button", { name: "Switch to dark mode" }),
      );
      expect(meta.getAttribute("content")).toBe("#0f1115");
    } finally {
      meta.remove();
    }
  });

  it("follows live OS changes until the customer picks a theme", () => {
    const system = mockSystemTheme(false);
    renderToggle();

    act(() => system.setDark(true));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(storedTheme()).toBeNull();

    act(() => system.setDark(false));
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    // An explicit choice is saved and stops OS changes from overriding it.
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));
    expect(storedTheme()).toBe("dark");

    act(() => system.setDark(false));
    act(() => system.setDark(true));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("ignores invalid saved values and falls back to the OS preference", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "sepia");
    mockSystemTheme(true);
    renderToggle();

    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("stays in sync when another tab changes the saved theme", () => {
    mockSystemTheme(false);
    renderToggle();
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    const event = new Event("storage");
    Object.defineProperty(event, "key", { value: THEME_STORAGE_KEY });
    Object.defineProperty(event, "newValue", { value: "dark" });

    act(() => {
      window.dispatchEvent(event);
    });

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(
      screen.getByRole("button", { name: "Switch to light mode" }),
    ).toBeTruthy();
  });
});
