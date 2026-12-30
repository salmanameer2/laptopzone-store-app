import { describe, expect, it } from "vitest";
import { buildProductPayload } from "./productService";

describe("buildProductPayload specification separation", () => {
  it("forwards only accessory specification fields for accessories", () => {
    const payload = buildProductPayload({
      name: "Logitech MX Master 3S",
      type: "accessory",
      specifications: {
        accessoryType: "Wireless Mouse",
        model: "MX Master 3S",
        material: "Recycled plastic",
        features: "Silent clicks",
        // Stray laptop fields from another tab must never be submitted.
        processor: "Intel Core i7",
        ram: "16GB",
        storageType: "NVMe SSD",
        additional: [{ label: "Battery", value: "70 days" }],
      },
    });

    expect(payload.type).toBe("Accessory");
    expect(payload.specifications).toEqual({
      accessoryType: "Wireless Mouse",
      model: "MX Master 3S",
      material: "Recycled plastic",
      features: "Silent clicks",
      additional: [{ label: "Battery", value: "70 days" }],
    });
    for (const laptopKey of [
      "processor",
      "ram",
      "storageType",
      "storage",
      "display",
      "graphics",
      "screenSize",
      "operatingSystem",
    ]) {
      expect(payload.specifications).not.toHaveProperty(laptopKey);
    }
  });

  it("forwards only laptop specification fields for laptops", () => {
    const payload = buildProductPayload({
      name: "Lenovo ThinkPad T14",
      type: "laptop",
      specifications: {
        processor: "Intel Core Ultra 7",
        ram: "32GB",
        storageType: "NVMe SSD",
        storageCapacity: "1TB",
        // Stray accessory fields must never be submitted.
        accessoryType: "Wireless Mouse",
        model: "MX Master 3S",
        material: "ABS plastic",
        features: "Silent clicks",
        additional: [],
      },
    });

    expect(payload.type).toBe("Laptop");
    expect(payload.specifications).toEqual({
      processor: "Intel Core Ultra 7",
      ram: "32GB",
      storageType: "NVMe SSD",
      storageCapacity: "1TB",
      additional: [],
    });
    for (const accessoryKey of [
      "accessoryType",
      "model",
      "compatibility",
      "connectionType",
      "color",
      "warranty",
      "material",
      "features",
    ]) {
      expect(payload.specifications).not.toHaveProperty(accessoryKey);
    }
  });

  it("keeps explicit partial specification updates without a type", () => {
    const payload = buildProductPayload({
      specifications: {
        processor: "Intel Core Ultra 7",
        storageType: "NVMe SSD",
      },
    });

    expect(payload.type).toBeUndefined();
    expect(payload.specifications).toEqual({
      processor: "Intel Core Ultra 7",
      storageType: "NVMe SSD",
      additional: [],
    });
  });
});
