import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Header from "./Header";
import CustomerLayout from "./CustomerLayout";
import ThemeProvider from "../../context/ThemeProvider";
import { NAV_LINKS } from "../../utils/constants";

function renderHeader(initialEntry = "/") {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Header />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

function getHeader(container) {
  return container.querySelector("header");
}

beforeEach(() => {
  Object.defineProperty(window, "scrollY", {
    configurable: true,
    writable: true,
    value: 0,
  });
});

afterEach(() => {
  document.body.style.overflow = "";
});

describe("Header", () => {
  it("renders the logo, every primary route, the active pill and the Shop Now CTA", () => {
    const { container } = renderHeader("/");
    const header = getHeader(container);

    const logo = within(header).getByRole("link", {
      name: /Laptop Zone By JK — Home/i,
    });
    expect(logo.getAttribute("href")).toBe("/");

    const nav = within(header).getByRole("navigation", {
      name: "Primary navigation",
    });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => link.textContent.trim())).toEqual(
      NAV_LINKS.map((link) => link.label),
    );
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      NAV_LINKS.map((link) => link.to),
    );

    expect(
      within(nav).getByRole("link", { name: "Home" }).getAttribute("aria-current"),
    ).toBe("page");
    expect(
      within(nav).getByRole("link", { name: "Laptops" }).getAttribute("aria-current"),
    ).toBeNull();

    const cta = within(header).getByRole("link", { name: /Shop Now/i });
    expect(cta.getAttribute("href")).toBe("/laptops");
  });

  it.each([
    ["/laptops", "Laptops"],
    ["/accessories", "Accessories"],
    ["/products", "All Products"],
    ["/products/macbook-air-m3", "All Products"],
    ["/about", "About"],
    ["/contact", "Contact"],
  ])("highlights %s as %s", (path, expectedLabel) => {
    const { container } = renderHeader(path);
    const nav = within(getHeader(container)).getByRole("navigation", {
      name: "Primary navigation",
    });
    const activeLinks = within(nav)
      .getAllByRole("link")
      .filter((link) => link.getAttribute("aria-current") === "page");

    expect(activeLinks).toHaveLength(1);
    expect(activeLinks[0].textContent.trim()).toBe(expectedLabel);
  });

  it("morphs into the compact capsule when scrolling down and restores at the top", () => {
    const { container } = renderHeader("/");
    const header = getHeader(container);
    expect(header.dataset.scrolled).toBe("false");

    window.scrollY = 240;
    fireEvent.scroll(window);
    expect(header.dataset.scrolled).toBe("true");

    window.scrollY = 4;
    fireEvent.scroll(window);
    expect(header.dataset.scrolled).toBe("false");
  });

  it("opens an accessible mobile menu with all links and CTAs, then closes on a link click", () => {
    renderHeader("/");
    const toggle = screen.getByRole("button", {
      name: "Open navigation menu",
    });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.getAttribute("aria-controls")).toBe("mobile-navigation");

    fireEvent.click(toggle);

    expect(
      screen.getByRole("button", { name: "Close navigation menu" }).getAttribute(
        "aria-expanded",
      ),
    ).toBe("true");

    const panel = document.getElementById("mobile-navigation");
    expect(panel).toBeTruthy();
    expect(document.body.style.overflow).toBe("hidden");

    const mobileNav = within(panel).getByRole("navigation", {
      name: "Mobile navigation",
    });
    const mobileLinks = within(mobileNav).getAllByRole("link");
    expect(mobileLinks.map((link) => link.textContent.trim())).toEqual(
      NAV_LINKS.map((link) => link.label),
    );
    expect(
      within(mobileNav).getByRole("link", { name: "Home" }).getAttribute(
        "aria-current",
      ),
    ).toBe("page");
    expect(
      within(panel).getByRole("link", { name: /Shop Now/i }).getAttribute("href"),
    ).toBe("/laptops");
    expect(
      within(panel).getByRole("link", { name: /Wholesale Inquiry/i }),
    ).toBeTruthy();

    fireEvent.click(within(mobileNav).getByRole("link", { name: "Laptops" }));

    expect(document.getElementById("mobile-navigation")).toBeNull();
    expect(document.body.style.overflow).toBe("");
    expect(
      screen.getByRole("button", { name: "Open navigation menu" }).getAttribute(
        "aria-expanded",
      ),
    ).toBe("false");
  });

  it("closes the mobile menu on Escape and returns focus to the toggle", () => {
    renderHeader("/");
    const toggle = screen.getByRole("button", {
      name: "Open navigation menu",
    });
    fireEvent.click(toggle);
    expect(document.getElementById("mobile-navigation")).toBeTruthy();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(document.getElementById("mobile-navigation")).toBeNull();
    expect(document.activeElement).toBe(toggle);
  });

  it("closes the mobile menu when clicking outside or on the backdrop", () => {
    renderHeader("/");
    const toggle = screen.getByRole("button", {
      name: "Open navigation menu",
    });

    fireEvent.click(toggle);
    expect(document.getElementById("mobile-navigation")).toBeTruthy();
    fireEvent.pointerDown(document.body);
    expect(document.getElementById("mobile-navigation")).toBeNull();

    fireEvent.click(toggle);
    const panel = document.getElementById("mobile-navigation");
    const backdrop = panel.previousElementSibling;
    fireEvent.click(backdrop);
    expect(document.getElementById("mobile-navigation")).toBeNull();
  });

  it("renders the theme toggle in the header and switches theme on click", () => {
    window.localStorage.clear();
    renderHeader("/");

    const darkToggle = within(getHeader(document.body)).getByRole("button", {
      name: "Switch to dark mode",
    });
    expect(darkToggle.querySelector("svg").classList.contains("lucide-sun")).toBe(true);

    fireEvent.click(darkToggle);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(window.localStorage.getItem("laptopzone-theme")).toBe("dark");

    const lightToggle = within(getHeader(document.body)).getByRole("button", {
      name: "Switch to light mode",
    });
    expect(lightToggle.querySelector("svg").classList.contains("lucide-moon")).toBe(true);

    fireEvent.click(lightToggle);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(window.localStorage.getItem("laptopzone-theme")).toBe("light");
  });

  it("renders only once inside the customer layout", () => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={["/about"]}>
          <Routes>
            <Route element={<CustomerLayout />}>
              <Route path="/about" element={<p>About page</p>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(screen.getAllByRole("banner")).toHaveLength(1);
    expect(screen.getByText("About page")).toBeTruthy();
  });
});
