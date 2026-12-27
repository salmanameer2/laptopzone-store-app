const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const {
  ADMIN_TOKEN,
  CATEGORY_ID,
  NOW,
  PRODUCT_ID,
  categoryDoc,
  closeListening,
  mockQuery,
  productDoc,
  request,
  setTestEnv,
  startListening,
  validProductBody,
  withAdminAuth,
  withPatches,
} = require("./helpers/phase4TestUtils");

setTestEnv();

const { app } = require("../server");
const Admin = require("../models/Admin");
const Product = require("../models/Product");
const Category = require("../models/Category");
const Inventory = require("../models/Inventory");
const {
  validateProductCreate,
  validateProductUpdate,
} = require("../validators/productValidators");
const { toAdminProduct, toPublicProduct } = require("../utils/serializers");

let httpServer;
let baseUrl;

before(async () => {
  ({ server: httpServer, baseUrl } = await startListening(app));
});

after(async () => {
  await closeListening(httpServer);
});

const structuredLaptopSpecs = {
  processor: "Intel Core Ultra 7 155H",
  ram: "16GB LPDDR5X",
  storageType: "NVMe SSD",
  storageCapacity: "512GB",
  graphics: "Intel Arc Graphics",
  screenSize: "14-inch 2.8K OLED",
  operatingSystem: "Windows 11 Pro",
};

const accessorySpecs = {
  accessoryType: "Wireless Mouse",
  model: "MX Master 3S",
  compatibility: "Windows, macOS, Linux, USB-C devices",
  connectionType: "Bluetooth 5.1 / USB-C",
  color: "Graphite",
  warranty: "1 Year Official Warranty",
};

test("laptop validation accepts the structured laptop specification fields", () => {
  const result = validateProductCreate(
    validProductBody({
      specifications: {
        ...structuredLaptopSpecs,
        processor: `  ${structuredLaptopSpecs.processor}  `,
      },
    }),
  );

  assert.deepEqual(result.errors, []);
  for (const [key, value] of Object.entries(structuredLaptopSpecs)) {
    assert.equal(result.value.specifications[key], value);
  }
  assert.equal(result.value.specifications.additional.length, 0);
});

test("accessory validation accepts accessory fields without any laptop specs", () => {
  const result = validateProductCreate(
    validProductBody({
      name: "Logitech MX Master 3S",
      slug: "logitech-mx-master-3s",
      sku: "LZ-MX-MASTER-3S",
      brand: "Logitech",
      type: "Accessory",
      specifications: {
        ...accessorySpecs,
        model: `  ${accessorySpecs.model}  `,
      },
    }),
  );

  assert.deepEqual(result.errors, []);
  for (const [key, value] of Object.entries(accessorySpecs)) {
    assert.equal(result.value.specifications[key], value);
  }
  // Legacy laptop fields stay present as empty defaults for compatibility.
  for (const key of [
    "processor",
    "ram",
    "storage",
    "graphics",
    "display",
    "operatingSystem",
    "connectivity",
    "battery",
  ]) {
    assert.equal(result.value.specifications[key], "");
  }

  const noSpecs = validateProductCreate(
    validProductBody({
      type: "Accessory",
      specifications: { additional: [{ label: "Ports", value: "HDMI" }] },
    }),
  );
  assert.deepEqual(noSpecs.errors, []);
  // Optional new keys are only added when supplied; serializers/model fill them.
  assert.equal(noSpecs.value.specifications.accessoryType, undefined);
  assert.equal(noSpecs.value.specifications.processor, "");
});

test("specification validation rejects non-string and overlong new fields", () => {
  const laptopError = validateProductCreate(
    validProductBody({
      specifications: {
        storageType: 512,
        screenSize: "x".repeat(161),
      },
    }),
  );
  assert.equal(laptopError.value, null);
  assert.ok(
    laptopError.errors.includes("Specifications storageType must be a string."),
  );
  assert.ok(
    laptopError.errors.includes(
      "Specifications screenSize must be 160 characters or fewer.",
    ),
  );

  const accessoryError = validateProductCreate(
    validProductBody({
      type: "Accessory",
      specifications: {
        accessoryType: ["Mouse"],
        warranty: "w".repeat(161),
      },
    }),
  );
  assert.equal(accessoryError.value, null);
  assert.ok(
    accessoryError.errors.includes(
      "Specifications accessoryType must be a string.",
    ),
  );
  assert.ok(
    accessoryError.errors.includes(
      "Specifications warranty must be 160 characters or fewer.",
    ),
  );
});

test("partial specification updates only include supplied keys", () => {
  const update = validateProductUpdate({
    specifications: {
      storageType: "  NVMe SSD  ",
      storageCapacity: "",
    },
  });

  assert.deepEqual(update.errors, []);
  assert.deepEqual(update.value.specifications, {
    storageType: "NVMe SSD",
    storageCapacity: "",
  });

  const invalid = validateProductUpdate({
    specifications: { accessoryType: 123 },
  });
  assert.equal(invalid.value, null);
  assert.ok(
    invalid.errors.includes("Specifications accessoryType must be a string."),
  );
});

test("Product model validates structured laptop and accessory specification fields", async () => {
  const base = {
    name: "Spec Test Product",
    slug: "spec-test-product",
    sku: "LZ-SPEC-TEST",
    brand: "Test Brand",
    category: CATEGORY_ID,
    condition: "New",
    retailPrice: 10000,
    wholesalePrice: 9000,
    status: "Draft",
  };

  const laptop = new Product({
    ...base,
    type: "Laptop",
    specifications: structuredLaptopSpecs,
  });
  await laptop.validate();
  assert.equal(laptop.specifications.storageType, "NVMe SSD");
  assert.equal(laptop.specifications.screenSize, "14-inch 2.8K OLED");

  const accessory = new Product({
    ...base,
    slug: "spec-test-accessory",
    sku: "LZ-SPEC-ACC",
    type: "Accessory",
    specifications: accessorySpecs,
  });
  await accessory.validate();
  assert.equal(accessory.specifications.accessoryType, "Wireless Mouse");
  assert.equal(accessory.specifications.warranty, "1 Year Official Warranty");
  assert.equal(accessory.specifications.processor, "");

  const tooLong = new Product({
    ...base,
    type: "Accessory",
    specifications: { color: "c".repeat(161) },
  });
  await assert.rejects(
    () => tooLong.validate(),
    (error) => {
      assert.equal(error.name, "ValidationError");
      assert.ok(error.errors["specifications.color"]);
      return true;
    },
  );
});

test("POST /api/products creates an accessory using only accessory specifications", async () => {
  let createdProduct;

  await withAdminAuth(
    Admin,
    [
      [Category, "exists", async () => ({ _id: CATEGORY_ID })],
      [Product, "exists", async () => null],
      [
        Product,
        "create",
        async (document) => {
          createdProduct = document;
          return {
            _id: PRODUCT_ID,
            ...document,
            createdAt: NOW,
            updatedAt: NOW,
          };
        },
      ],
      [
        Inventory,
        "create",
        async (document) => ({ _id: "inv-accessory", ...document }),
      ],
    ],
    async () => {
      const result = await request(baseUrl, "/api/products", {
        method: "POST",
        token: ADMIN_TOKEN,
        body: validProductBody({
          name: "Logitech MX Master 3S",
          slug: "logitech-mx-master-3s",
          sku: "LZ-MX-MASTER-3S",
          brand: "Logitech",
          type: "Accessory",
          specifications: accessorySpecs,
        }),
      });

      assert.equal(result.status, 201);
      assert.equal(result.json.success, true);
      assert.equal(result.json.data.type, "Accessory");
      assert.equal(result.json.data.specifications.model, "MX Master 3S");
      assert.equal(
        result.json.data.specifications.compatibility,
        accessorySpecs.compatibility,
      );
      assert.equal(result.json.data.specifications.processor, "");
      assert.equal(result.json.data.specifications.storageType, "");
    },
  );

  assert.equal(createdProduct.type, "Accessory");
  assert.equal(createdProduct.specifications.accessoryType, "Wireless Mouse");
  assert.equal(createdProduct.specifications.processor, "");
});

test("PUT /api/products/:id preserves legacy and omitted specification fields", async () => {
  const existingLaptop = productDoc({
    category: categoryDoc({ _id: CATEGORY_ID }),
    specifications: {
      processor: "Old CPU",
      ram: "8GB",
      storage: "1TB NVMe SSD",
      graphics: "Old GPU",
      display: "15.6-inch FHD",
      operatingSystem: "Windows 10",
      connectivity: "Wi-Fi 5, Bluetooth 4.2",
      battery: "50Wh",
      additional: [{ label: "Warranty", value: "1 Year" }],
    },
  });
  let updateCall;

  await withAdminAuth(
    Admin,
    [
      [Product, "findById", () => mockQuery(existingLaptop)],
      [Category, "exists", async () => ({ _id: CATEGORY_ID })],
      [Product, "exists", async () => null],
      [
        Product,
        "findByIdAndUpdate",
        (...args) => {
          updateCall = args;
          const mergedSpecs = args[1].$set.specifications;
          return mockQuery(
            productDoc({
              category: categoryDoc({ _id: CATEGORY_ID }),
              specifications: mergedSpecs,
            }),
          );
        },
      ],
    ],
    async () => {
      const result = await request(baseUrl, `/api/products/${PRODUCT_ID}`, {
        method: "PUT",
        token: ADMIN_TOKEN,
        body: {
          specifications: {
            processor: "Intel Core Ultra 7",
            storageType: "NVMe SSD",
            storageCapacity: "512GB",
            screenSize: "14-inch OLED",
            operatingSystem: "Windows 11 Pro",
          },
        },
      });

      assert.equal(result.status, 200);
      assert.equal(result.json.data.specifications.processor, "Intel Core Ultra 7");
      assert.equal(result.json.data.specifications.storageType, "NVMe SSD");
      assert.equal(result.json.data.specifications.screenSize, "14-inch OLED");
      // Legacy fields and unrelated specs are not cleared by a partial form.
      assert.equal(result.json.data.specifications.storage, "1TB NVMe SSD");
      assert.equal(result.json.data.specifications.display, "15.6-inch FHD");
      assert.equal(result.json.data.specifications.ram, "8GB");
      assert.equal(
        result.json.data.specifications.connectivity,
        "Wi-Fi 5, Bluetooth 4.2",
      );
      assert.equal(result.json.data.specifications.battery, "50Wh");
      assert.deepEqual(result.json.data.specifications.additional, [
        { label: "Warranty", value: "1 Year" },
      ]);
    },
  );

  const savedSpecs = updateCall[1].$set.specifications;
  assert.equal(savedSpecs.processor, "Intel Core Ultra 7");
  assert.equal(savedSpecs.storageType, "NVMe SSD");
  assert.equal(savedSpecs.storageCapacity, "512GB");
  assert.equal(savedSpecs.screenSize, "14-inch OLED");
  assert.equal(savedSpecs.operatingSystem, "Windows 11 Pro");
  assert.equal(savedSpecs.storage, "1TB NVMe SSD");
  assert.equal(savedSpecs.display, "15.6-inch FHD");
  assert.equal(savedSpecs.ram, "8GB");
  assert.equal(savedSpecs.connectivity, "Wi-Fi 5, Bluetooth 4.2");
  assert.equal(savedSpecs.battery, "50Wh");
});

test("PUT /api/products/:id merges partial accessory specs without wiping sibling fields", async () => {
  const existingAccessory = productDoc({
    category: categoryDoc({
      _id: CATEGORY_ID,
      name: "Mice & Keyboards",
      slug: "mice-keyboards",
      type: "Accessory",
    }),
    type: "Accessory",
    specifications: {
      ...accessorySpecs,
      additional: [{ label: "Battery", value: "70 days" }],
    },
  });
  let updateCall;

  await withAdminAuth(
    Admin,
    [
      [Product, "findById", () => mockQuery(existingAccessory)],
      [Category, "exists", async () => ({ _id: CATEGORY_ID })],
      [Product, "exists", async () => null],
      [
        Product,
        "findByIdAndUpdate",
        (...args) => {
          updateCall = args;
          return mockQuery(
            productDoc({
              category: existingAccessory.category,
              type: "Accessory",
              specifications: args[1].$set.specifications,
            }),
          );
        },
      ],
    ],
    async () => {
      const result = await request(baseUrl, `/api/products/${PRODUCT_ID}`, {
        method: "PUT",
        token: ADMIN_TOKEN,
        body: {
          specifications: {
            model: "MX Master 3S for Business",
            color: "Pale Grey",
          },
        },
      });

      assert.equal(result.status, 200);
      assert.equal(
        result.json.data.specifications.model,
        "MX Master 3S for Business",
      );
      assert.equal(result.json.data.specifications.color, "Pale Grey");
      assert.equal(
        result.json.data.specifications.accessoryType,
        "Wireless Mouse",
      );
      assert.equal(
        result.json.data.specifications.compatibility,
        accessorySpecs.compatibility,
      );
      assert.equal(result.json.data.specifications.warranty, accessorySpecs.warranty);
      assert.deepEqual(result.json.data.specifications.additional, [
        { label: "Battery", value: "70 days" },
      ]);
    },
  );

  const savedSpecs = updateCall[1].$set.specifications;
  assert.equal(savedSpecs.accessoryType, "Wireless Mouse");
  assert.equal(savedSpecs.compatibility, accessorySpecs.compatibility);
  assert.equal(savedSpecs.connectionType, accessorySpecs.connectionType);
  assert.equal(savedSpecs.warranty, accessorySpecs.warranty);
});

test("product serializers expose both laptop and accessory specification fields", () => {
  const product = productDoc({
    category: categoryDoc({ _id: CATEGORY_ID }),
    specifications: {
      ...accessorySpecs,
      storageType: "NVMe SSD",
      storageCapacity: "512GB",
      screenSize: "14-inch",
      additional: [],
    },
  });

  for (const serialize of [toPublicProduct, toAdminProduct]) {
    const output = serialize(product, { now: NOW });
    assert.equal(output.specifications.accessoryType, "Wireless Mouse");
    assert.equal(output.specifications.connectionType, "Bluetooth 5.1 / USB-C");
    assert.equal(output.specifications.warranty, "1 Year Official Warranty");
    assert.equal(output.specifications.storageType, "NVMe SSD");
    assert.equal(output.specifications.storageCapacity, "512GB");
    assert.equal(output.specifications.screenSize, "14-inch");
    assert.equal(output.specifications.processor, "");
  }
});

test("serializers fill new specification fields for legacy documents", () => {
  const legacy = productDoc({
    category: categoryDoc({ _id: CATEGORY_ID }),
    specifications: {
      processor: "Core i7",
      storage: "512GB SSD",
      additional: [],
    },
  });

  const output = toPublicProduct(legacy, { now: NOW });
  assert.equal(output.specifications.processor, "Core i7");
  assert.equal(output.specifications.storage, "512GB SSD");
  assert.equal(output.specifications.storageType, "");
  assert.equal(output.specifications.storageCapacity, "");
  assert.equal(output.specifications.screenSize, "");
  assert.equal(output.specifications.accessoryType, "");
  assert.equal(output.specifications.model, "");
});
