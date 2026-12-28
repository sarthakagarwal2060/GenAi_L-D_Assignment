import test from "node:test";
import assert from "node:assert/strict";
import { products } from "../src/data/products.js";
import {
  parseRamGB,
  searchProduct,
  filterProducts,
  checkStock,
  calculateBundlePrice,
} from "../src/services/catalogueLogic.js";
import { createCatalogueTools } from "../src/tools/catalogueTools.js";
import { createApp } from "../src/app.js";

async function withServer(app, fn) {
  const server = app.listen(0);
  const { port } = server.address();
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("parseRamGB parses valid RAM strings and safely returns null for missing specs", () => {
  assert.equal(parseRamGB("16GB"), 16);
  assert.equal(parseRamGB("8 gb"), 8);
  assert.equal(parseRamGB(undefined), null);
});

test("filterProducts enforces inclusive maxPrice, RAM filter, and includes stock metadata", () => {
  const under60k = filterProducts(products, { category: "laptop", maxPrice: 60000 });
  assert.deepEqual(
    under60k.products.map((p) => p.name),
    ["Lenovo IdeaPad", "ASUS Vivobook", "Dell Inspiron"],
  );

  const ram16Under60k = filterProducts(products, { category: "laptop", maxPrice: 60000, minRamGB: 16 });
  assert.equal(ram16Under60k.count, 2);
  assert.equal(ram16Under60k.products.find((p) => p.name === "ASUS Vivobook").inStock, true);
  assert.equal(ram16Under60k.products.find((p) => p.name === "Dell Inspiron").inStock, false);

  const accessoriesWithRam = filterProducts(products, { category: "accessories", minRamGB: 8 });
  assert.equal(accessoriesWithRam.count, 0);
});

test("searchProduct, checkStock, and bonus calculateBundlePrice work deterministically", () => {
  assert.equal(searchProduct(products, "macbook air").product.price, 90000);
  assert.equal(searchProduct(products, "Unknown Laptop").found, false);
  assert.equal(checkStock(products, "Dell Inspiron").inStock, false);
  assert.equal(checkStock(products, "Dell Inspiron").status, "out of stock");

  const bundle = calculateBundlePrice(
    products,
    [
      { productName: "ASUS Vivobook", quantity: 1 },
      { productName: "Logitech Mouse", quantity: 1 },
      { productName: "Mechanical Keyboard", quantity: 1 },
    ],
    60000,
  );
  assert.equal(bundle.total, 60000);
  assert.equal(bundle.withinBudget, true);
  assert.equal(bundle.allAvailable, true);
});

test("catalogue tools validate Zod schemas", async () => {
  const [searchTool, filterTool, stockTool, bundleTool] = createCatalogueTools(products);
  assert.equal(JSON.parse(await searchTool.invoke({ productName: "MacBook Air" })).product.price, 90000);
  assert.equal(JSON.parse(await filterTool.invoke({ category: "laptop", maxPrice: 55000 })).count, 2);
  assert.equal(JSON.parse(await stockTool.invoke({ productName: "Dell Inspiron" })).inStock, false);
  assert.equal(
    JSON.parse(await bundleTool.invoke({ items: [{ productName: "ASUS Vivobook", quantity: 1 }], maxBudget: 50000 }))
      .withinBudget,
    false,
  );
  await assert.rejects(() => filterTool.invoke({ category: "laptop", maxPrice: -5 }));
});

test("POST /shopping/chat enforces 400 and 200 contracts", async () => {
  const app = createApp({
    chatShopping: async () => "ASUS Vivobook costs INR 55,000 and is in stock.",
  });
  await withServer(app, async (base) => {
    const bad = await fetch(`${base}/shopping/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "" }),
    });
    assert.equal(bad.status, 400);

    const ok = await fetch(`${base}/shopping/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "Recommend a 16GB laptop under 60000" }),
    });
    assert.equal(ok.status, 200);
    assert.deepEqual(await ok.json(), { response: "ASUS Vivobook costs INR 55,000 and is in stock." });
  });
});
