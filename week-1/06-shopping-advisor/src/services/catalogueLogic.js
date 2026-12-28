export function parseRamGB(ram) {
  if (typeof ram !== "string") return null;
  const match = ram.trim().match(/^(\d+(?:\.\d+)?)\s*gb$/i);
  return match ? Number(match[1]) : null;
}

function formatProduct(product) {
  return {
    ...product,
    currency: "INR",
    inStock: product.stock > 0,
  };
}

export function searchProduct(catalogue, productName) {
  const normalized = String(productName ?? "").trim().toLowerCase();
  if (!normalized) {
    return { found: false, message: "productName is required." };
  }

  const exact = catalogue.find((p) => p.name.toLowerCase() === normalized);
  if (exact) {
    return { found: true, product: formatProduct(exact) };
  }

  const partialMatches = catalogue.filter((p) => p.name.toLowerCase().includes(normalized));
  if (partialMatches.length === 1) {
    return { found: true, product: formatProduct(partialMatches[0]) };
  }
  if (partialMatches.length > 1) {
    return {
      found: true,
      multipleMatches: true,
      products: partialMatches.map(formatProduct),
    };
  }

  return {
    found: false,
    productName: normalized,
    message: `No store product found matching "${productName}".`,
  };
}

export function filterProducts(catalogue, { category, maxPrice, minRamGB }) {
  const normalizedCategory = String(category ?? "").trim().toLowerCase();

  const matches = catalogue.filter((product) => {
    if (normalizedCategory && product.category.toLowerCase() !== normalizedCategory) {
      return false;
    }
    if (maxPrice !== undefined && product.price > maxPrice) {
      return false;
    }
    if (minRamGB !== undefined) {
      const productRam = parseRamGB(product.ram);
      if (productRam === null || productRam < minRamGB) {
        return false;
      }
    }
    return true;
  });

  return {
    currency: "INR",
    filters: {
      category: normalizedCategory || null,
      maxPrice: maxPrice ?? null,
      minRamGB: minRamGB ?? null,
    },
    count: matches.length,
    products: matches.map(formatProduct),
  };
}

export function checkStock(catalogue, productName) {
  const result = searchProduct(catalogue, productName);
  if (!result.found) {
    return { found: false, productName, message: result.message };
  }
  if (result.multipleMatches) {
    return {
      found: true,
      multipleMatches: true,
      items: result.products.map((p) => ({
        name: p.name,
        stock: p.stock,
        inStock: p.inStock,
        status: p.inStock ? "in stock" : "out of stock",
      })),
    };
  }
  const p = result.product;
  return {
    found: true,
    name: p.name,
    price: p.price,
    currency: "INR",
    stock: p.stock,
    inStock: p.inStock,
    status: p.inStock ? "in stock" : "out of stock",
  };
}

export function calculateBundlePrice(catalogue, items, maxBudget) {
  if (!Array.isArray(items) || items.length === 0) {
    return { valid: false, message: "At least one item is required." };
  }

  const lineItems = [];
  let total = 0;
  let allAvailable = true;

  for (const item of items) {
    const qty = item.quantity;
    if (!Number.isInteger(qty) || qty <= 0) {
      return { valid: false, message: `Invalid quantity for "${item.productName}".` };
    }
    const found = searchProduct(catalogue, item.productName);
    if (!found.found || found.multipleMatches) {
      return {
        valid: false,
        message: `Could not uniquely resolve product "${item.productName}".`,
      };
    }
    const p = found.product;
    const subtotal = p.price * qty;
    const sufficientStock = p.stock >= qty;
    if (!sufficientStock) allAvailable = false;
    total += subtotal;
    lineItems.push({
      name: p.name,
      unitPrice: p.price,
      quantity: qty,
      subtotal,
      stockAvailable: p.stock,
      sufficientStock,
    });
  }

  const response = {
    valid: true,
    currency: "INR",
    lineItems,
    total,
    allAvailable,
  };

  if (maxBudget !== undefined) {
    response.maxBudget = maxBudget;
    response.withinBudget = total <= maxBudget;
    response.difference = maxBudget - total;
  }

  return response;
}
