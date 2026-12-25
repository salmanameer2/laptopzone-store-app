import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import Hero from "./Hero";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Hero", () => {
  it("uses the provided showcase artwork as a CSS background without calling an API", () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("Unexpected network request"));

    const { container } = render(
      <MemoryRouter>
        <Hero />
      </MemoryRouter>,
    );

    expect(screen.getByText("New · Used · Refurbished")).toBeTruthy();
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.textContent).toContain("Powerful laptops.");
    expect(heading.textContent).toContain("Featherlight");
    expect(heading.textContent).toContain("by design.");
    expect(
      screen.getByText(/From ultrathin ultrabooks to gaming powerhouses/),
    ).toBeTruthy();

    const heroSection = container.querySelector("section.hero-stage");
    expect(heroSection).toBeTruthy();
    expect(heroSection.style.backgroundImage).toContain(
      "/hero/hero-redesign.jpeg",
    );
    expect(heroSection.style.backgroundImage).toContain("url(");
    expect(heroSection.style.backgroundSize).toBe("cover");
    expect(heroSection.style.backgroundRepeat).toBe("no-repeat");
    // The artwork must live on the section background, not a standalone <img>.
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText(/Hero artwork: a featherlight silver laptop/i)).toBeTruthy();

    const shopLink = screen.getByRole("link", { name: /Shop Laptops/i });
    expect(shopLink.getAttribute("href")).toBe("/laptops");
    const wholesaleLink = screen.getByRole("link", {
      name: /Wholesale Inquiry/i,
    });
    expect(wholesaleLink.getAttribute("href")).toBe("/contact");

    expect(screen.getByText("Free Delivery")).toBeTruthy();
    expect(screen.getByText("100% Genuine")).toBeTruthy();
    expect(screen.getByText("Easy Installments")).toBeTruthy();
    expect(screen.getByText("Expert Support")).toBeTruthy();

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
