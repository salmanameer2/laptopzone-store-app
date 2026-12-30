import { describe, expect, it } from "vitest";
import {
  normalizeAdminProduct,
  normalizeAdminSettings,
  normalizeInquiry,
  normalizePublicProduct,
  normalizePublicSettings,
} from "./adapters";

const baseRawProduct = {
  id: "prod-1",
  name: "ASUS ROG Strix G16",
  slug: "asus-rog-strix-g16",
  sku: "LZ-ROG-G16",
  brand: "ASUS",
  category: {
    id: "cat-1",
    name: "Gaming Laptops",
    slug: "gaming-laptops",
    type: "Laptop",
  },
  type: "Laptop",
  condition: "New",
  shortDescription: "Gaming laptop",
  description: "Detailed description",
  retailPrice: 250000,
  salePrice: 200000,
  saleActive: true,
  discountPercent: 20,
  badges: ["Hot Deal", "New Arrival", "Hot Deal", "Arbitrary Badge"],
  highlights: ["  RTX 4060 graphics  ", "", "165Hz display"],
  images: [
    {
      url: "/images/p-1.jpg",
      alt: "Back view",
      isPrimary: false,
      publicId: "lz/products/back",
    },
    {
      url: "/images/p-2.jpg",
      alt: "Front view",
      isPrimary: true,
      publicId: "lz/products/front",
    },
  ],
  specifications: {
    processor: "Intel Core i7-13650HX",
    ram: "16GB DDR5",
    storage: "1TB NVMe SSD",
    display: "16-inch QHD+ 240Hz",
    additional: [
      { label: "Warranty", value: "1 Year" },
      { label: "Ignored", value: "" },
    ],
  },
  featured: true,
  wholesalePrice: 230000,
  status: "Active",
};

describe("normalizePublicProduct (Phase 7 promotions, badges, highlights, specs)", () => {
  it("shows active sale price, discount, allowlisted badges, highlights, and available specs only", () => {
    const product = normalizePublicProduct(baseRawProduct);

    expect(product.price).toBe(200000);
    expect(product.oldPrice).toBe(250000);
    expect(product.retailPrice).toBe(250000);
    expect(product.salePrice).toBe(200000);
    expect(product.saleActive).toBe(true);
    expect(product.discountPercent).toBe(20);

    expect(product.badges).toEqual([
      { label: "Hot Deal", tone: expect.any(String) },
      { label: "New Arrival", tone: expect.any(String) },
    ]);
    expect(product.badge).toEqual({ label: "Hot Deal", tone: "red" });
    expect(product.highlights).toEqual(["RTX 4060 graphics", "165Hz display"]);

    // Only populated spec fields become display entries.
    expect(product.specEntries.map((entry) => entry.label)).toEqual([
      "Processor",
      "Memory (RAM)",
      "Storage",
      "Display",
      "Warranty",
    ]);
    expect(product.specEntries[0].value).toBe("Intel Core i7-13650HX");
    expect(product.specEntries[4].group).toBe("Other");

    // Public adapters never invent private data or stock/rating claims.
    expect(product.wholesalePrice).toBeUndefined();
    expect(product.badgeLabels).toBeUndefined();
    expect(product.stock).toBeNull();
    expect(product.rating).toBeNull();
    expect(product.reviews).toBeNull();
    expect(product.images).toEqual(["/images/p-2.jpg", "/images/p-1.jpg"]);
    expect(product.imageObjects.map((image) => image.url)).toEqual([
      "/images/p-2.jpg",
      "/images/p-1.jpg",
    ]);
    expect(product.imageObjects.every((image) => !("publicId" in image))).toBe(
      true,
    );
  });

  it("falls back to the regular price when a sale is inactive or invalid", () => {
    const expired = normalizePublicProduct({
      ...baseRawProduct,
      saleActive: false,
      salePrice: null,
    });
    expect(expired.price).toBe(250000);
    expect(expired.oldPrice).toBe(0);
    expect(expired.salePrice).toBeNull();
    expect(expired.saleActive).toBe(false);
    expect(expired.discountPercent).toBe(0);

    const invalidSale = normalizePublicProduct({
      ...baseRawProduct,
      salePrice: 300000,
      saleActive: true,
      discountPercent: 10,
    });
    expect(invalidSale.saleActive).toBe(false);
    expect(invalidSale.price).toBe(250000);
  });

  it("supports accessories without laptop specifications", () => {
    const accessory = normalizePublicProduct({
      ...baseRawProduct,
      name: "USB-C Docking Station",
      slug: "usb-c-docking-station",
      type: "Accessory",
      retailPrice: 18000,
      saleActive: false,
      salePrice: null,
      badges: [],
      highlights: [],
      specifications: {
        additional: [{ label: "Ports", value: "HDMI, USB-C, USB-A" }],
      },
    });

    expect(accessory.type).toBe("accessory");
    expect(accessory.badges).toEqual([]);
    expect(accessory.badge).toBeNull();
    expect(accessory.highlights).toEqual([]);
    expect(accessory.shortSpecs).toBe("");
    expect(accessory.specEntries).toEqual([
      { group: "Other", label: "Ports", value: "HDMI, USB-C, USB-A" },
    ]);
    expect(accessory.specifications).toEqual({
      accessoryType: "",
      model: "",
      compatibility: "",
      connectionType: "",
      color: "",
      warranty: "",
      material: "",
      features: "",
      additional: [{ label: "Ports", value: "HDMI, USB-C, USB-A" }],
    });
    expect(accessory.specifications).not.toHaveProperty("processor");
    expect(accessory.processor).toBeUndefined();
    expect(accessory.ram).toBeUndefined();
  });

  it("renders structured laptop specifications and ignores empty legacy fields", () => {
    const laptop = normalizePublicProduct({
      ...baseRawProduct,
      specifications: {
        processor: "Intel Core Ultra 7 155H",
        ram: "32GB LPDDR5X",
        storageType: "NVMe SSD",
        storageCapacity: "1TB",
        graphics: "Intel Arc Graphics",
        screenSize: "14-inch 2.8K OLED",
        operatingSystem: "Windows 11 Pro",
        // Legacy values should not duplicate the structured storage/display.
        storage: "Legacy 1TB NVMe SSD",
        display: "Legacy 14-inch display",
        // Stray accessory values must not leak into a laptop.
        accessoryType: "Wireless Mouse",
        model: "MX Master 3S",
        material: "ABS plastic",
        features: "Silent clicks",
        additional: [],
      },
    });

    expect(laptop.specifications).not.toHaveProperty("accessoryType");
    expect(laptop.specifications).not.toHaveProperty("material");
    expect(laptop.accessoryType).toBeUndefined();
    expect(laptop.material).toBeUndefined();
    expect(laptop.specEntries).toEqual([
      {
        group: "Processor",
        label: "Processor",
        value: "Intel Core Ultra 7 155H",
      },
      { group: "Memory", label: "Memory (RAM)", value: "32GB LPDDR5X" },
      { group: "Storage", label: "Storage type", value: "NVMe SSD" },
      { group: "Storage", label: "Storage capacity", value: "1TB" },
      { group: "Display", label: "Screen size", value: "14-inch 2.8K OLED" },
      {
        group: "Graphics",
        label: "Graphics",
        value: "Intel Arc Graphics",
      },
      {
        group: "Operating System",
        label: "Operating system",
        value: "Windows 11 Pro",
      },
    ]);
    expect(laptop.shortSpecs).toBe(
      [
        "Intel Core Ultra 7 155H",
        "32GB LPDDR5X",
        "NVMe SSD 1TB",
        "14-inch 2.8K OLED",
      ].join(" · "),
    );
    expect(laptop.specEntries.some((entry) => entry.value.includes("Legacy"))).toBe(
      false,
    );
  });

  it("renders accessory-specific specifications without laptop fields", () => {
    const accessory = normalizePublicProduct({
      ...baseRawProduct,
      name: "Logitech MX Master 3S",
      slug: "logitech-mx-master-3s",
      type: "Accessory",
      category: {
        ...baseRawProduct.category,
        id: "cat-accessories",
        name: "Mice & Keyboards",
        slug: "mice-keyboards",
        type: "Accessory",
      },
      specifications: {
        // Stray laptop fields must not leak into an accessory display.
        processor: "Should not render",
        ram: "16GB",
        accessoryType: "Wireless Mouse",
        model: "MX Master 3S",
        compatibility: "Windows, macOS, Linux",
        connectionType: "Bluetooth 5.1 / USB-C",
        color: "Graphite",
        material: "Recycled plastic",
        features: "Silent clicks, 4000 DPI",
        warranty: "1 Year Official Warranty",
        additional: [{ label: "Battery", value: "70 days" }],
      },
    });

    expect(accessory.type).toBe("accessory");
    expect(accessory.specifications).not.toHaveProperty("processor");
    expect(accessory.specifications).not.toHaveProperty("ram");
    expect(accessory.specifications.material).toBe("Recycled plastic");
    expect(accessory.specifications.features).toBe("Silent clicks, 4000 DPI");
    expect(accessory.processor).toBeUndefined();
    expect(accessory.ram).toBeUndefined();
    expect(accessory.material).toBe("Recycled plastic");
    expect(accessory.features).toBe("Silent clicks, 4000 DPI");
    expect(accessory.specEntries).toEqual([
      { group: "Accessory", label: "Accessory type", value: "Wireless Mouse" },
      { group: "Accessory", label: "Model", value: "MX Master 3S" },
      {
        group: "Compatibility",
        label: "Compatibility",
        value: "Windows, macOS, Linux",
      },
      {
        group: "Connection",
        label: "Connection type",
        value: "Bluetooth 5.1 / USB-C",
      },
      { group: "Appearance", label: "Color", value: "Graphite" },
      {
        group: "Appearance",
        label: "Material",
        value: "Recycled plastic",
      },
      {
        group: "Features",
        label: "Features",
        value: "Silent clicks, 4000 DPI",
      },
      {
        group: "Warranty",
        label: "Warranty",
        value: "1 Year Official Warranty",
      },
      { group: "Other", label: "Battery", value: "70 days" },
    ]);
    expect(accessory.shortSpecs).toBe(
      [
        "Wireless Mouse",
        "MX Master 3S",
        "Windows, macOS, Linux",
        "Bluetooth 5.1 / USB-C",
        "Graphite",
        "Recycled plastic",
        "Silent clicks, 4000 DPI",
      ].join(" · "),
    );
    expect(
      accessory.specEntries.some((entry) =>
        ["Processor", "Memory (RAM)"].includes(entry.label),
      ),
    ).toBe(false);
  });
});

describe("normalizeAdminProduct", () => {
  it("includes private admin fields and never leaks them through the public adapter", () => {
    const admin = normalizeAdminProduct({
      ...baseRawProduct,
      saleStartDate: "2026-06-01T00:00:00.000Z",
      saleEndDate: "2026-06-30T00:00:00.000Z",
      featuredOrder: 3,
    });
    const publicProduct = normalizePublicProduct(baseRawProduct);

    expect(admin.wholesalePrice).toBe(230000);
    expect(admin.status).toBe("active");
    expect(admin.featuredOrder).toBe(3);
    expect(admin.salePriceRaw).toBe(200000);
    expect(admin.saleStartDate).toBe("2026-06-01T00:00:00.000Z");
    expect(admin.saleEndDate).toBe("2026-06-30T00:00:00.000Z");
    expect(admin.badgeLabels).toEqual(["Hot Deal", "New Arrival"]);
    expect(admin.imageObjects[0].publicId).toBe("lz/products/front");

    expect(publicProduct.wholesalePrice).toBeUndefined();
    expect(publicProduct.featuredOrder).toBeUndefined();
    expect(publicProduct.saleStartDate).toBeUndefined();
  });

  it("keeps accessory admin specs accessory-only even with stray laptop data", () => {
    const admin = normalizeAdminProduct({
      ...baseRawProduct,
      name: "Logitech MX Master 3S",
      sku: "LZ-MX-3S",
      type: "Accessory",
      category: {
        ...baseRawProduct.category,
        id: "cat-accessories",
        name: "Mice & Keyboards",
        slug: "mice-keyboards",
        type: "Accessory",
      },
      specifications: {
        processor: "Stray laptop CPU",
        ram: "16GB",
        accessoryType: "Wireless Mouse",
        model: "MX Master 3S",
        material: "Recycled plastic",
        features: "Silent clicks",
        warranty: "1 Year Official Warranty",
        additional: [],
      },
    });

    expect(admin.type).toBe("accessory");
    expect(admin.specifications).toEqual({
      accessoryType: "Wireless Mouse",
      model: "MX Master 3S",
      compatibility: "",
      connectionType: "",
      color: "",
      warranty: "1 Year Official Warranty",
      material: "Recycled plastic",
      features: "Silent clicks",
      additional: [],
    });
    expect(admin.processor).toBeUndefined();
    expect(admin.specEntries).toEqual([
      { group: "Accessory", label: "Accessory type", value: "Wireless Mouse" },
      { group: "Accessory", label: "Model", value: "MX Master 3S" },
      {
        group: "Appearance",
        label: "Material",
        value: "Recycled plastic",
      },
      { group: "Features", label: "Features", value: "Silent clicks" },
      {
        group: "Warranty",
        label: "Warranty",
        value: "1 Year Official Warranty",
      },
    ]);
  });
});

describe("settings adapters", () => {
  it("fills public defaults when values are missing and builds contact links", () => {
    const settings = normalizePublicSettings({
      businessName: "",
      phone: "",
      whatsapp: "",
      email: "",
      address: {},
      hours: [],
      socials: { facebook: " https://www.facebook.com/laptopzone " },
      footerInfo: {},
    });

    expect(settings.name).toBeTruthy();
    expect(settings.phoneDisplay).toBeTruthy();
    expect(settings.phoneHref).toMatch(/^tel:/);
    expect(settings.whatsappNumber).toMatch(/^\d+$/);
    expect(settings.email).toContain("@");
    expect(settings.address.length).toBeGreaterThan(0);
    expect(settings.hours.length).toBeGreaterThan(0);
    expect(settings.socials).toEqual([
      { label: "Facebook", href: "https://www.facebook.com/laptopzone" },
    ]);
    expect(settings.updatedAt).toBeUndefined();
  });

  it("returns stored admin values verbatim without inventing defaults", () => {
    const adminSettings = normalizeAdminSettings({
      businessName: "Laptop Zone Lahore",
      tagline: "Laptops & More",
      description: "Trusted laptop shop.",
      phone: "+92 300 1234567",
      whatsapp: "+92 300 1234567",
      email: "hello@example.com",
      address: {
        line1: "Shop 24, Hall Road",
        line2: "",
        city: "Lahore",
        country: "Pakistan",
      },
      mapUrl: "https://www.google.com/maps/search/?api=1&query=Hall+Road+Lahore",
      hours: [{ days: "Mon - Sat", time: "10:00 AM - 9:00 PM" }],
      socials: { facebook: "", instagram: "", youtube: "", x: "" },
      footerInfo: { about: "Genuine products.", note: "Visit us." },
      siteUrl: "https://laptopzone.pk",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });

    expect(adminSettings.name).toBe("Laptop Zone Lahore");
    expect(adminSettings.phoneHref).toBe("tel:+923001234567");
    expect(adminSettings.whatsappNumber).toBe("923001234567");
    expect(adminSettings.addressLine1).toBe("Shop 24, Hall Road");
    expect(adminSettings.address).toEqual([
      "Shop 24, Hall Road",
      "Lahore, Pakistan",
    ]);
    expect(adminSettings.socials).toEqual([]);
    expect(adminSettings.footerAbout).toBe("Genuine products.");
    expect(adminSettings.siteUrl).toBe("https://laptopzone.pk");
    expect(adminSettings.updatedAt).toBe("2026-01-01T00:00:00.000Z");

    const empty = normalizeAdminSettings(null);
    expect(empty.name).toBe("");
    expect(empty.email).toBe("");
    expect(empty.address).toEqual([]);
    expect(empty.hours).toEqual([]);
  });
});

describe("normalizeInquiry", () => {
  it("maps wholesale details and internal notes from admin responses", () => {
    const inquiry = normalizeInquiry({
      id: "abc123456789",
      customerName: "Bilal Ahmed",
      contactPerson: "Bilal Ahmed",
      businessName: "Bilal Traders",
      email: "buyer@example.com",
      phone: "+92 300 1112223",
      whatsapp: "+92 300 1112223",
      inquiryType: "Wholesale",
      product: { id: "prod-1", name: "ThinkPad T14", slug: "thinkpad-t14" },
      productOfInterest: "Lenovo ThinkPad T14",
      estimatedQuantity: "25",
      subject: "Bulk quote",
      message: "Need 25 units.",
      internalNotes: "Call after Friday.",
      status: "In Progress",
      isRead: true,
      createdAt: "2026-01-01T00:00:00.000Z",
    });

    expect(inquiry.reference).toBe("INQ-456789");
    expect(inquiry.type).toBe("wholesale");
    expect(inquiry.typeTitle).toBe("Wholesale");
    expect(inquiry.status).toBe("in_progress");
    expect(inquiry.contactPerson).toBe("Bilal Ahmed");
    expect(inquiry.businessName).toBe("Bilal Traders");
    expect(inquiry.estimatedQuantity).toBe(25);
    expect(inquiry.productOfInterest).toBe("Lenovo ThinkPad T14");
    expect(inquiry.internalNotes).toBe("Call after Friday.");
    expect(inquiry.isRead).toBe(true);
  });
});
