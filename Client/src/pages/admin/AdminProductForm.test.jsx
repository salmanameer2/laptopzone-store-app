import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { normalizeAdminProduct } from "../../services/adapters";

const mocks = vi.hoisted(() => ({
  fetchAdminCategories: vi.fn(),
  fetchAdminProduct: vi.fn(),
  fetchInventoryItem: vi.fn(),
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  notifyAdminDataChanged: vi.fn(),
}));

vi.mock("../../services/categoryService", () => ({
  fetchAdminCategories: mocks.fetchAdminCategories,
}));

vi.mock("../../services/inventoryService", () => ({
  fetchInventoryItem: mocks.fetchInventoryItem,
}));

vi.mock("../../services/productService", () => ({
  createProduct: mocks.createProduct,
  fetchAdminProduct: mocks.fetchAdminProduct,
  updateProduct: mocks.updateProduct,
}));

vi.mock("../../utils/adminEvents", () => ({
  notifyAdminDataChanged: mocks.notifyAdminDataChanged,
}));

vi.mock("../../hooks/usePageTitle", () => ({
  default: () => {},
}));

vi.mock("../../components/admin/ProductImagePicker", () => ({
  default: () => <div data-testid="product-image-picker" />,
}));

import AdminProductForm from "./AdminProductForm";

const CATEGORIES = [
  {
    id: "cat-laptops",
    name: "Gaming Laptops",
    slug: "gaming-laptops",
    type: "laptop",
    status: "active",
  },
  {
    id: "cat-accessories",
    name: "Mice & Keyboards",
    slug: "mice-keyboards",
    type: "accessory",
    status: "active",
  },
];

const LAPTOP_FIELD_LABELS = [
  /^Processor/i,
  /^Memory \(RAM\)/i,
  /^Storage type/i,
  /^Storage capacity/i,
  /^Graphics/i,
  /^Screen size/i,
  /^Operating system/i,
  /^Connectivity/i,
  /^Battery/i,
];

const ACCESSORY_FIELD_LABELS = [
  /^Accessory type/i,
  /^Model/i,
  /^Compatibility/i,
  /^Connection type/i,
  /^Color/i,
  /^Warranty/i,
  /^Material/i,
  /^Features/i,
];

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  mocks.fetchAdminCategories.mockReset();
  mocks.fetchAdminProduct.mockReset();
  mocks.fetchInventoryItem.mockReset();
  mocks.createProduct.mockReset();
  mocks.updateProduct.mockReset();
  mocks.notifyAdminDataChanged.mockReset();

  mocks.fetchAdminCategories.mockResolvedValue(CATEGORIES);
  mocks.fetchAdminProduct.mockResolvedValue(null);
  mocks.fetchInventoryItem.mockResolvedValue(null);
  mocks.createProduct.mockImplementation(async (payload) => ({
    id: "new-product",
    name: payload.name,
  }));
  mocks.updateProduct.mockImplementation(async (id, payload) => ({
    id,
    name: payload.name,
  }));
});

function renderForm(initialPath = "/admin/products/add") {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/admin/products/add" element={<AdminProductForm />} />
        <Route
          path="/admin/products/edit/:id"
          element={<AdminProductForm />}
        />
        <Route path="/admin/products" element={<div>Products list</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

async function waitForForm() {
  await screen.findByLabelText(/^Product name/i);
}

function changeField(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function fillRequiredBasics({
  name = "Test Product",
  sku = "LZ-TEST-001",
  brand = "Test Brand",
  categoryId = "cat-laptops",
  price = "200000",
  wholesalePrice = "180000",
} = {}) {
  changeField(/^Product name/i, name);
  changeField(/^SKU/i, sku);
  changeField(/^Brand/i, brand);
  changeField(/^Category/i, categoryId);
  changeField(/^Retail price/i, price);
  changeField(/^Wholesale price/i, wholesalePrice);
}

function expectLaptopFields(visible) {
  for (const label of LAPTOP_FIELD_LABELS) {
    if (visible) expect(screen.getByLabelText(label)).toBeTruthy();
    else expect(screen.queryByLabelText(label)).toBeNull();
  }
}

function expectAccessoryFields(visible) {
  for (const label of ACCESSORY_FIELD_LABELS) {
    if (visible) expect(screen.getByLabelText(label)).toBeTruthy();
    else expect(screen.queryByLabelText(label)).toBeNull();
  }
}

describe("AdminProductForm category-specific specifications", () => {
  it("switches fields dynamically when the category or product type changes", async () => {
    renderForm();
    await waitForForm();

    expect(
      screen.getByRole("button", { name: "Laptop" }).getAttribute("aria-pressed"),
    ).toBe("true");
    expectLaptopFields(true);
    expectAccessoryFields(false);

    // Description guidance and placeholders are type-specific.
    expect(screen.getByLabelText(/^Short description/i).placeholder).toContain(
      "Core i7",
    );
    expect(screen.getByLabelText(/^Full description/i).placeholder).toContain(
      "processor",
    );
    expect(screen.getByLabelText(/^Short description/i).placeholder).not.toContain(
      "70-day battery",
    );

    // Selecting an accessory category updates both the type and visible specs.
    changeField(/^Category/i, "cat-accessories");
    expect(
      screen
        .getByRole("button", { name: "Accessory" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expectLaptopFields(false);
    expectAccessoryFields(true);
    expect(screen.getByLabelText(/^Short description/i).placeholder).toContain(
      "Wireless mouse",
    );
    expect(
      screen.getByLabelText(/^Short description/i).placeholder,
    ).not.toContain("Core i7");
    expect(screen.getByLabelText(/^Full description/i).placeholder).toContain(
      "compatibility",
    );
    expect(screen.getByLabelText(/^Full description/i).placeholder).not.toContain(
      "processor",
    );

    // Toggling the type moves back to laptop specs and clears the mismatch.
    fireEvent.click(screen.getByRole("button", { name: "Laptop" }));
    expect(
      screen.getByRole("button", { name: "Laptop" }).getAttribute("aria-pressed"),
    ).toBe("true");
    expectLaptopFields(true);
    expectAccessoryFields(false);

    // Category switching still works in the other direction.
    changeField(/^Category/i, "cat-accessories");
    expectLaptopFields(false);
    expectAccessoryFields(true);
    changeField(/^Category/i, "cat-laptops");
    expectLaptopFields(true);
    expectAccessoryFields(false);
  });

  it("submits accessory-only specification fields for accessories", async () => {
    renderForm();
    await waitForForm();

    changeField(/^Category/i, "cat-accessories");
    fillRequiredBasics({
      name: "Logitech MX Master 3S",
      sku: "lz-mx-3s",
      brand: "Logitech",
      categoryId: "cat-accessories",
      price: "18000",
      wholesalePrice: "15000",
    });

    changeField(/^Accessory type/i, "  Wireless Mouse  ");
    changeField(/^Model/i, "MX Master 3S");
    changeField(/^Compatibility/i, "Windows, macOS, Linux");
    changeField(/^Connection type/i, "Bluetooth 5.1 / USB-C");
    changeField(/^Color/i, "Graphite");
    changeField(/^Material/i, "Recycled plastic");
    changeField(/^Features/i, "Silent clicks, 4000 DPI");
    changeField(/^Warranty/i, "1 Year Official Warranty");

    fireEvent.click(screen.getByRole("button", { name: /Add Product/i }));

    await waitFor(() => expect(mocks.createProduct).toHaveBeenCalledTimes(1));
    const payload = mocks.createProduct.mock.calls[0][0];

    expect(payload.type).toBe("accessory");
    expect(payload.categoryId).toBe("cat-accessories");
    expect(payload.brand).toBe("Logitech");
    expect(payload.sku).toBe("LZ-MX-3S");
    expect(payload.specifications).toEqual({
      accessoryType: "Wireless Mouse",
      model: "MX Master 3S",
      compatibility: "Windows, macOS, Linux",
      connectionType: "Bluetooth 5.1 / USB-C",
      color: "Graphite",
      warranty: "1 Year Official Warranty",
      material: "Recycled plastic",
      features: "Silent clicks, 4000 DPI",
      additional: [],
    });
    for (const laptopKey of [
      "processor",
      "ram",
      "storageType",
      "storageCapacity",
      "graphics",
      "screenSize",
      "operatingSystem",
      "storage",
      "display",
      "connectivity",
      "battery",
    ]) {
      expect(payload.specifications).not.toHaveProperty(laptopKey);
    }
    expect(mocks.notifyAdminDataChanged).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("Products list")).toBeTruthy();
  });

  it("submits only the structured laptop specification fields", async () => {
    renderForm();
    await waitForForm();

    fillRequiredBasics({
      name: "Lenovo ThinkPad T14",
      sku: "lz-t14-g4",
      brand: "Lenovo",
      categoryId: "cat-laptops",
    });

    changeField(/^Processor/i, "Intel Core Ultra 7 155H");
    changeField(/^Memory \(RAM\)/i, "32GB LPDDR5X");
    changeField(/^Storage type/i, "  NVMe SSD  ");
    changeField(/^Storage capacity/i, "1TB");
    changeField(/^Graphics/i, "Intel Arc Graphics");
    changeField(/^Screen size/i, "14-inch 2.8K OLED");
    changeField(/^Operating system/i, "Windows 11 Pro");
    changeField(/^Connectivity/i, "Wi-Fi 6E, Bluetooth 5.3");
    changeField(/^Battery/i, "72Wh");

    fireEvent.click(screen.getByRole("button", { name: /Add Product/i }));

    await waitFor(() => expect(mocks.createProduct).toHaveBeenCalledTimes(1));
    const payload = mocks.createProduct.mock.calls[0][0];

    expect(payload.type).toBe("laptop");
    expect(payload.specifications).toEqual({
      processor: "Intel Core Ultra 7 155H",
      ram: "32GB LPDDR5X",
      storageType: "NVMe SSD",
      storageCapacity: "1TB",
      graphics: "Intel Arc Graphics",
      screenSize: "14-inch 2.8K OLED",
      operatingSystem: "Windows 11 Pro",
      connectivity: "Wi-Fi 6E, Bluetooth 5.3",
      battery: "72Wh",
      additional: [],
    });
    for (const key of [
      "accessoryType",
      "model",
      "compatibility",
      "connectionType",
      "color",
      "warranty",
      "material",
      "features",
      "storage",
      "display",
    ]) {
      expect(payload.specifications).not.toHaveProperty(key);
    }
  });

  it("validates active field lengths and clears stale spec errors when switching type", async () => {
    renderForm();
    await waitForForm();

    changeField(/^Category/i, "cat-accessories");
    fillRequiredBasics({
      name: "Overlong Accessory",
      sku: "LZ-OVERLONG",
      brand: "Test Brand",
      categoryId: "cat-accessories",
    });
    changeField(/^Color/i, "x".repeat(161));

    fireEvent.click(screen.getByRole("button", { name: /Add Product/i }));

    expect(
      await screen.findByText("Keep this specification under 160 characters."),
    ).toBeTruthy();
    expect(mocks.createProduct).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Laptop" }));
    expect(
      screen.queryByText("Keep this specification under 160 characters."),
    ).toBeNull();
  });

  it("prefills accessory specifications when editing and preserves category-only fields on save", async () => {
    mocks.fetchAdminProduct.mockResolvedValue(
      normalizeAdminProduct({
        id: "prod-accessory",
        name: "Logitech MX Master 3S",
        slug: "logitech-mx-master-3s",
        sku: "LZ-MX-3S",
        brand: "Logitech",
        category: {
          id: "cat-accessories",
          name: "Mice & Keyboards",
          slug: "mice-keyboards",
          type: "Accessory",
        },
        type: "Accessory",
        condition: "New",
        retailPrice: 18000,
        wholesalePrice: 15000,
        status: "Draft",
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
          additional: [{ label: "Battery", value: "70 days" }],
        },
      }),
    );

    renderForm("/admin/products/edit/prod-accessory");
    await waitForForm();

    expect(
      screen
        .getByRole("button", { name: "Accessory" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expectLaptopFields(false);
    expectAccessoryFields(true);
    expect(screen.getByLabelText(/^Accessory type/i).value).toBe(
      "Wireless Mouse",
    );
    expect(screen.getByLabelText(/^Model/i).value).toBe("MX Master 3S");
    expect(screen.getByLabelText(/^Compatibility/i).value).toContain("macOS");
    expect(screen.getByLabelText(/^Material/i).value).toBe("Recycled plastic");
    expect(screen.getByLabelText(/^Features/i).value).toBe(
      "Silent clicks, 4000 DPI",
    );

    changeField(/^Model/i, "MX Master 3S for Business");
    fireEvent.click(screen.getByRole("button", { name: /Save Changes/i }));

    await waitFor(() => expect(mocks.updateProduct).toHaveBeenCalledTimes(1));
    expect(mocks.updateProduct.mock.calls[0][0]).toBe("prod-accessory");
    const payload = mocks.updateProduct.mock.calls[0][1];
    expect(payload.type).toBe("accessory");
    expect(payload.specifications).toEqual({
      accessoryType: "Wireless Mouse",
      model: "MX Master 3S for Business",
      compatibility: "Windows, macOS, Linux",
      connectionType: "Bluetooth 5.1 / USB-C",
      color: "Graphite",
      material: "Recycled plastic",
      features: "Silent clicks, 4000 DPI",
      warranty: "1 Year Official Warranty",
      additional: [{ label: "Battery", value: "70 days" }],
    });
    expect(payload.specifications).not.toHaveProperty("processor");
  });

  it("maps legacy laptop storage and display values into the new fields on edit", async () => {
    mocks.fetchAdminProduct.mockResolvedValue(
      normalizeAdminProduct({
        id: "prod-legacy",
        name: "Legacy Laptop",
        slug: "legacy-laptop",
        sku: "LZ-LEGACY-1",
        brand: "Legacy Brand",
        category: {
          id: "cat-laptops",
          name: "Gaming Laptops",
          slug: "gaming-laptops",
          type: "Laptop",
        },
        type: "Laptop",
        condition: "Used",
        retailPrice: 120000,
        wholesalePrice: 100000,
        status: "Draft",
        images: [{ url: "/images/legacy.jpg", isPrimary: true }],
        specifications: {
          processor: "Core i7",
          ram: "16GB DDR4",
          storage: "1TB NVMe SSD",
          display: "15.6-inch Full HD",
          connectivity: "Wi-Fi 6",
          battery: "60Wh",
          additional: [],
        },
      }),
    );

    renderForm("/admin/products/edit/prod-legacy");
    await waitForForm();

    expectLaptopFields(true);
    expectAccessoryFields(false);
    expect(screen.getByLabelText(/^Storage capacity/i).value).toBe(
      "1TB NVMe SSD",
    );
    expect(screen.getByLabelText(/^Screen size/i).value).toBe(
      "15.6-inch Full HD",
    );
    expect(screen.getByLabelText(/^Connectivity/i).value).toBe("Wi-Fi 6");
    expect(screen.getByLabelText(/^Battery/i).value).toBe("60Wh");
    // Legacy-only fields are not shown as duplicate inputs.
    expect(screen.queryByLabelText(/^Display$/i)).toBeNull();
    expect(screen.queryByLabelText(/^Storage$/i)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Save Changes/i }));

    await waitFor(() => expect(mocks.updateProduct).toHaveBeenCalledTimes(1));
    const payload = mocks.updateProduct.mock.calls[0][1];
    expect(payload.specifications.storageCapacity).toBe("1TB NVMe SSD");
    expect(payload.specifications.screenSize).toBe("15.6-inch Full HD");
    expect(payload.specifications.connectivity).toBe("Wi-Fi 6");
    expect(payload.specifications.battery).toBe("60Wh");
    expect(payload.specifications).not.toHaveProperty("storage");
    expect(payload.specifications).not.toHaveProperty("display");
    expect(payload.specifications).not.toHaveProperty("accessoryType");
  });

  it("omits blank fields of the new type when changing an existing product's type", async () => {
    mocks.fetchAdminProduct.mockResolvedValue(
      normalizeAdminProduct({
        id: "prod-laptop",
        name: "Lenovo ThinkPad T14",
        slug: "lenovo-thinkpad-t14",
        sku: "LZ-T14",
        brand: "Lenovo",
        category: {
          id: "cat-laptops",
          name: "Gaming Laptops",
          slug: "gaming-laptops",
          type: "Laptop",
        },
        type: "Laptop",
        condition: "New",
        retailPrice: 250000,
        wholesalePrice: 220000,
        status: "Draft",
        images: [{ url: "/images/t14.jpg", isPrimary: true }],
        specifications: {
          processor: "Intel Core Ultra 7",
          ram: "16GB DDR5",
          storageType: "NVMe SSD",
          storageCapacity: "512GB",
          additional: [{ label: "Ports", value: "2x Thunderbolt 4" }],
        },
      }),
    );

    renderForm("/admin/products/edit/prod-laptop");
    await waitForForm();

    fireEvent.click(screen.getByRole("button", { name: "Accessory" }));
    expectLaptopFields(false);
    expectAccessoryFields(true);
    changeField(/^Category/i, "cat-accessories");
    changeField(/^Accessory type/i, "Wireless Mouse");

    fireEvent.click(screen.getByRole("button", { name: /Save Changes/i }));

    await waitFor(() => expect(mocks.updateProduct).toHaveBeenCalledTimes(1));
    const payload = mocks.updateProduct.mock.calls[0][1];
    expect(payload.type).toBe("accessory");
    // Only the filled accessory field is sent; blank accessory fields are
    // omitted so unrelated stored data is preserved by the backend merge.
    expect(payload.specifications).toEqual({
      accessoryType: "Wireless Mouse",
      additional: [{ label: "Ports", value: "2x Thunderbolt 4" }],
    });
    expect(payload.specifications).not.toHaveProperty("model");
    expect(payload.specifications).not.toHaveProperty("processor");
  });
});
