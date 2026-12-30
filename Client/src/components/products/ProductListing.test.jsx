import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../services/productService", () => ({
  fetchPublicProducts: vi.fn(),
}));

vi.mock("../../services/categoryService", () => ({
  fetchPublicCategories: vi.fn(),
}));

import ProductListing from "./ProductListing";
import { normalizePublicProduct } from "../../services/adapters";
import { fetchPublicProducts } from "../../services/productService";
import { fetchPublicCategories } from "../../services/categoryService";

function listingProduct(overrides = {}) {
  return normalizePublicProduct({
    id: "prod-sale",
    name: "Active Sale Laptop",
    slug: "active-sale-laptop",
    sku: "LZ-SALE-01",
    brand: "ASUS",
    type: "Laptop",
    condition: "New",
    retailPrice: 250000,
    salePrice: 200000,
    saleActive: true,
    discountPercent: 20,
    images: [{ url: "/images/product.jpg", isPrimary: true }],
    specifications: { processor: "Core i7" },
    ...overrides,
  });
}

function listingResponse(params = {}) {
  return {
    items: [listingProduct()],
    pagination: {
      page: params.page || 1,
      limit: params.limit || 9,
      total: 12,
      totalPages: 3,
    },
  };
}

function renderListing(initialEntry = "/products") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ProductListing />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  fetchPublicProducts.mockReset();
  fetchPublicCategories.mockReset();
  fetchPublicCategories.mockResolvedValue([]);
  fetchPublicProducts.mockImplementation(async (params = {}) =>
    listingResponse(params),
  );
});

describe("ProductListing effective-price filtering and sorting", () => {
  it("sends search, category, price range, sort and page together to the API", async () => {
    renderListing(
      "/products?q=rog&category=gaming-laptops&price=50k-150k&sort=price-asc&page=2",
    );

    expect(await screen.findByText("Active Sale Laptop")).toBeTruthy();

    await waitFor(() => {
      expect(fetchPublicProducts).toHaveBeenCalledWith(
        expect.objectContaining({
          search: "rog",
          category: "gaming-laptops",
          minPrice: 50000,
          maxPrice: 150000,
          sort: "price-asc",
          page: 2,
          limit: 9,
        }),
      );
    });
  });

  it("sends only minPrice for the open-ended top bracket and maps descending sort", async () => {
    renderListing("/products?price=above-250k&sort=price-desc");

    expect(await screen.findByText("Active Sale Laptop")).toBeTruthy();

    await waitFor(() => {
      const listingCall = fetchPublicProducts.mock.calls
        .map(([params]) => params)
        .find((params) => params?.minPrice === 250000);
      expect(listingCall).toBeTruthy();
      expect(listingCall.maxPrice).toBeUndefined();
      expect(listingCall.sort).toBe("price-desc");
      expect(listingCall.page).toBe(1);
    });
  });

  it("resets to page 1 when the sort or price filter changes", async () => {
    renderListing("/products?page=2");

    expect(await screen.findByText("Active Sale Laptop")).toBeTruthy();
    await waitFor(() => {
      expect(fetchPublicProducts).toHaveBeenCalledWith(
        expect.objectContaining({ page: 2, limit: 9 }),
      );
    });

    fireEvent.change(screen.getByLabelText("Sort by"), {
      target: { value: "price-desc" },
    });

    await waitFor(() => {
      expect(fetchPublicProducts).toHaveBeenCalledWith(
        expect.objectContaining({ sort: "price-desc", page: 1 }),
      );
    });

    fireEvent.click(
      screen.getByRole("button", { name: "PKR 50,000 – 150,000" }),
    );

    await waitFor(() => {
      expect(fetchPublicProducts).toHaveBeenCalledWith(
        expect.objectContaining({
          sort: "price-desc",
          minPrice: 50000,
          maxPrice: 150000,
          page: 1,
        }),
      );
    });
  });

  it("shows accessory-only data when browsing accessories with a search", async () => {
    fetchPublicProducts.mockImplementation(async (params = {}) => ({
      items: [
        listingProduct({
          name: "Logitech MX Master 3S",
          slug: "logitech-mx-master-3s",
          brand: "Logitech",
          type: "Accessory",
          specifications: {
            accessoryType: "Wireless Mouse",
            model: "MX Master 3S",
            connectionType: "Bluetooth 5.1 / USB-C",
            material: "Recycled plastic",
            // Stray laptop fields must not leak into an accessory card.
            processor: "Stray Laptop CPU",
            ram: "16GB DDR5",
          },
        }),
      ],
      pagination: {
        page: params.page || 1,
        limit: params.limit || 9,
        total: 1,
        totalPages: 1,
      },
    }));

    renderListing("/products?type=accessory&q=mouse");

    expect(await screen.findByText("Logitech MX Master 3S")).toBeTruthy();
    await waitFor(() => {
      expect(fetchPublicProducts).toHaveBeenCalledWith(
        expect.objectContaining({ search: "mouse", type: "accessory" }),
      );
    });

    const cardText = screen.getByText("Logitech MX Master 3S").closest("article")
      .textContent;
    expect(cardText).toContain("Wireless Mouse");
    expect(cardText).toContain("Bluetooth 5.1 / USB-C");
    expect(cardText).toContain("Recycled plastic");
    expect(cardText).not.toContain("Stray Laptop CPU");
    expect(cardText).not.toContain("16GB DDR5");
  });
});
