import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { normalizePublicProduct } from "../services/adapters";

const mocks = vi.hoisted(() => ({
  fetchPublicProductBySlug: vi.fn(),
  fetchPublicProducts: vi.fn(),
}));

vi.mock("../services/productService", () => ({
  fetchPublicProductBySlug: mocks.fetchPublicProductBySlug,
  fetchPublicProducts: mocks.fetchPublicProducts,
}));

vi.mock("../hooks/usePageMeta", () => ({
  default: () => {},
}));

vi.mock("../components/products/ProductGallery", () => ({
  default: ({ product }) => <div data-testid="gallery">{product.name}</div>,
}));

vi.mock("../components/common/InquiryForm", () => ({
  default: () => <div data-testid="inquiry-form" />,
}));

import ProductDetails from "./ProductDetails";

function renderDetails(slug) {
  return render(
    <MemoryRouter initialEntries={[`/products/${slug}`]}>
      <Routes>
        <Route path="/products/:slug" element={<ProductDetails />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  mocks.fetchPublicProductBySlug.mockReset();
  mocks.fetchPublicProducts.mockReset();
  mocks.fetchPublicProducts.mockResolvedValue({
    items: [],
    pagination: { page: 1, limit: 5, total: 0, totalPages: 0 },
  });
});

describe("ProductDetails type-specific display", () => {
  it("shows accessory specifications and hides stray laptop fields", async () => {
    mocks.fetchPublicProductBySlug.mockResolvedValue(
      normalizePublicProduct({
        id: "prod-accessory",
        name: "Logitech MX Master 3S",
        slug: "logitech-mx-master-3s",
        sku: "LZ-MX-3S",
        brand: "Logitech",
        type: "Accessory",
        category: {
          id: "cat-accessories",
          name: "Mice & Keyboards",
          slug: "mice-keyboards",
          type: "Accessory",
        },
        condition: "New",
        shortDescription: "Wireless mouse with silent clicks",
        description:
          "Ergonomic wireless mouse with silent clicks and USB-C charging.",
        retailPrice: 18000,
        images: [{ url: "/images/mx-master.jpg", isPrimary: true }],
        specifications: {
          accessoryType: "Wireless Mouse",
          model: "MX Master 3S",
          compatibility: "Windows, macOS, Linux",
          connectionType: "Bluetooth 5.1 / USB-C",
          color: "Graphite",
          material: "Recycled plastic",
          features: "Silent clicks, 4000 DPI",
          warranty: "1 Year Official Warranty",
          // Stray laptop fields must never render on an accessory page.
          processor: "Stray Laptop CPU",
          ram: "16GB DDR5",
          screenSize: "15.6-inch",
          additional: [{ label: "Battery", value: "70 days" }],
        },
      }),
    );

    renderDetails("logitech-mx-master-3s");

    expect(
      await screen.findByRole("heading", { name: "Logitech MX Master 3S" }),
    ).toBeTruthy();
    expect(screen.getByText("Ask About This Accessory")).toBeTruthy();
    expect(screen.getByText("Accessory type")).toBeTruthy();
    expect(screen.getByText("Wireless Mouse")).toBeTruthy();
    expect(screen.getAllByText("Compatibility").length).toBeGreaterThan(0);
    expect(screen.getByText("Windows, macOS, Linux")).toBeTruthy();
    expect(screen.getByText("Material")).toBeTruthy();
    expect(screen.getByText("Recycled plastic")).toBeTruthy();
    expect(screen.getAllByText("Features").length).toBeGreaterThan(0);
    expect(screen.getByText("Silent clicks, 4000 DPI")).toBeTruthy();
    expect(
      screen.getByText("Ergonomic wireless mouse with silent clicks and USB-C charging."),
    ).toBeTruthy();

    const pageText = document.body.textContent;
    expect(pageText).not.toContain("Stray Laptop CPU");
    expect(pageText).not.toContain("16GB DDR5");
    expect(pageText).not.toContain("15.6-inch");
    expect(pageText).not.toContain("Processor");
  });

  it("shows laptop specifications and hides stray accessory fields", async () => {
    mocks.fetchPublicProductBySlug.mockResolvedValue(
      normalizePublicProduct({
        id: "prod-laptop",
        name: "Lenovo ThinkPad T14",
        slug: "lenovo-thinkpad-t14",
        sku: "LZ-T14",
        brand: "Lenovo",
        type: "Laptop",
        category: {
          id: "cat-laptops",
          name: "Business Laptops",
          slug: "business-laptops",
          type: "Laptop",
        },
        condition: "New",
        shortDescription: "14-inch business laptop",
        description:
          "Reliable business laptop with a fast processor and all-day battery.",
        retailPrice: 250000,
        images: [{ url: "/images/t14.jpg", isPrimary: true }],
        specifications: {
          processor: "Intel Core Ultra 7 155H",
          ram: "32GB LPDDR5X",
          storageType: "NVMe SSD",
          storageCapacity: "1TB",
          graphics: "Intel Arc Graphics",
          screenSize: "14-inch 2.8K OLED",
          operatingSystem: "Windows 11 Pro",
          // Stray accessory fields must never render on a laptop page.
          accessoryType: "Stray Accessory Type",
          material: "Stray Material",
          warranty: "Stray Warranty",
          additional: [],
        },
      }),
    );

    renderDetails("lenovo-thinkpad-t14");

    expect(
      await screen.findByRole("heading", { name: "Lenovo ThinkPad T14" }),
    ).toBeTruthy();
    expect(screen.getByText("Ask About This Laptop")).toBeTruthy();
    expect(screen.getAllByText("Processor").length).toBeGreaterThan(0);
    expect(screen.getByText("Intel Core Ultra 7 155H")).toBeTruthy();
    expect(screen.getByText("Storage type")).toBeTruthy();
    expect(screen.getByText("NVMe SSD")).toBeTruthy();
    expect(screen.getByText("Storage capacity")).toBeTruthy();
    expect(screen.getByText("1TB")).toBeTruthy();
    expect(screen.getByText("Screen size")).toBeTruthy();
    expect(screen.getByText("14-inch 2.8K OLED")).toBeTruthy();
    expect(screen.getByText("Operating system")).toBeTruthy();
    expect(screen.getByText("Windows 11 Pro")).toBeTruthy();

    const pageText = document.body.textContent;
    expect(pageText).not.toContain("Stray Accessory Type");
    expect(pageText).not.toContain("Stray Material");
    expect(pageText).not.toContain("Stray Warranty");
    expect(pageText).not.toContain("Accessory type");
  });
});
