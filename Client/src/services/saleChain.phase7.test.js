import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { normalizePublicProduct, normalizeAdminProduct } from "./adapters";
import { buildProductPayload } from "./productService";

const require = createRequire(import.meta.url);

// Load the real server modules (pure logic, no DB needed).
const { validateProductCreate } = require(
  "../../../Server/validators/productValidators.js",
);
const { toPublicProduct, toAdminProduct } = require(
  "../../../Server/utils/serializers.js",
);

// Mirrors exactly what Client/src/pages/admin/AdminProductForm.jsx builds
// inside handleSubmit() when an admin enters a promotion.
function adminFormPayload({ salePrice, saleStartDate, saleEndDate }) {
  return {
    name: "Dell Inspiron 15",
    slug: "dell-inspiron-15",
    sku: "LZ-DELL-001",
    brand: "Dell",
    categoryId: "507f1f77bcf86cd799439011",
    type: "laptop",
    condition: "new",
    shortDescription: "Test laptop",
    description: "",
    specifications: {},
    retailPrice: 250000,
    wholesalePrice: 230000,
    salePrice: salePrice ?? null,
    saleStartDate: saleStartDate ?? null,
    saleEndDate: saleEndDate ?? null,
    badges: [],
    highlights: [],
    featuredOrder: 0,
    images: [{ url: "/images/product.jpg", isPrimary: true }],
    featured: false,
    status: "active",
    inventory: { quantity: 5, lowStockThreshold: 2 },
  };
}

/**
 * Runs the raw admin-form payload through the same translation layer that the
 * real createProduct()/updateProduct() services use (buildProductPayload),
 * then validates the canonical API payload with the server validator, and
 * finally simulates the HTTP JSON round-trip (Dates -> ISO strings).
 */
function apiChain(rawFormPayload) {
  const apiPayload = buildProductPayload(rawFormPayload);
  const { errors, value } = validateProductCreate(apiPayload);
  if (errors.length > 0 || !value) return { errors, value: null };
  return {
    errors,
    value: JSON.parse(JSON.stringify(value)),
  };
}

const NOW = new Date("2026-06-15T12:00:00.000Z");

describe("sale/promotion end-to-end (server serializer + client adapter)", () => {
  it("active sale without dates flows through to the storefront", () => {
    const payload = adminFormPayload({
      salePrice: 200000,
      saleStartDate: null,
      saleEndDate: null,
    });
    const { errors, value } = apiChain(payload);
    expect(errors).toEqual([]);

    // Simulate the saved Mongoose document + public API response.
    const doc = { ...value, _id: "507f1f77bcf86cd799439011" };
    const apiResponse = toPublicProduct(doc, { now: NOW });
    expect(apiResponse.saleActive).toBe(true);
    expect(apiResponse.salePrice).toBe(200000);
    expect(apiResponse.discountPercent).toBe(20);

    // Client adapter consumed by ProductCard / ProductDetails / listings.
    const product = normalizePublicProduct(apiResponse);
    expect(product.saleActive).toBe(true);
    expect(product.price).toBe(200000);
    expect(product.oldPrice).toBe(250000);
    expect(product.discountPercent).toBe(20);
  });

  it("active sale inside the date window flows through", () => {
    const payload = adminFormPayload({
      salePrice: 200000,
      saleStartDate: "2026-06-01T00:00:00.000Z",
      saleEndDate: "2026-06-30T23:59:59.000Z",
    });
    const { errors, value } = apiChain(payload);
    expect(errors).toEqual([]);

    const doc = { ...value, _id: "507f1f77bcf86cd799439011" };
    const apiResponse = toPublicProduct(doc, { now: NOW });
    const product = normalizePublicProduct(apiResponse);
    expect(product.saleActive).toBe(true);
    expect(product.price).toBe(200000);
    expect(product.oldPrice).toBe(250000);
  });

  it("expired sale is reported inactive by the API and renders at retail", () => {
    const payload = adminFormPayload({
      salePrice: 200000,
      saleStartDate: "2026-01-01T00:00:00.000Z",
      saleEndDate: "2026-01-31T00:00:00.000Z",
    });
    const { errors, value } = apiChain(payload);
    expect(errors).toEqual([]);

    const doc = { ...value, _id: "507f1f77bcf86cd799439011" };
    const apiResponse = toPublicProduct(doc, { now: NOW });
    expect(apiResponse.saleActive).toBe(false);
    expect(apiResponse.salePrice).toBeNull();

    const product = normalizePublicProduct(apiResponse);
    expect(product.saleActive).toBe(false);
    expect(product.price).toBe(250000);
    expect(product.oldPrice).toBe(0);
    expect(product.discountPercent).toBe(0);
  });

  it("admin serializer keeps the raw sale price for the edit form", () => {
    const payload = adminFormPayload({
      salePrice: 200000,
      saleStartDate: "2026-01-01T00:00:00.000Z",
      saleEndDate: "2026-01-31T00:00:00.000Z",
    });
    const { errors, value } = apiChain(payload);
    expect(errors).toEqual([]);

    const doc = { ...value, _id: "507f1f77bcf86cd799439011" };
    const adminResponse = toAdminProduct(doc, { now: NOW });
    const adminProduct = normalizeAdminProduct(adminResponse);
    expect(adminProduct.saleActive).toBe(false);
    expect(adminProduct.salePriceRaw).toBe(200000);
    expect(adminProduct.saleStartDate).toBe("2026-01-01T00:00:00.000Z");
  });
});
