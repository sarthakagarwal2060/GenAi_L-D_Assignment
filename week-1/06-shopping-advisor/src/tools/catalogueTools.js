import { tool } from "langchain";
import { z } from "zod";
import {
  searchProduct,
  filterProducts,
  checkStock,
  calculateBundlePrice,
} from "../services/catalogueLogic.js";

export function createCatalogueTools(catalogue) {
  const searchProductTool = tool(
    async ({ productName }) => {
      console.log(`[Tool Executed] search_product productName="${productName}"`);
      return JSON.stringify(searchProduct(catalogue, productName));
    },
    {
      name: "search_product",
      description:
        "Retrieve details (price in INR, category, RAM, stock) for a specific product in the internal store catalogue.",
      schema: z.object({
        productName: z.string().trim().min(1).describe("Product name in the store catalogue"),
      }),
    },
  );

  const filterProductsTool = tool(
    async ({ category, maxPrice, minRamGB }) => {
      console.log(
        `[Tool Executed] filter_products category="${category}" maxPrice=${maxPrice ?? "none"} minRamGB=${minRamGB ?? "none"}`,
      );
      return JSON.stringify(filterProducts(catalogue, { category, maxPrice, minRamGB }));
    },
    {
      name: "filter_products",
      description:
        "Filter internal store products by category, optional inclusive maxPrice in INR, and optional minRamGB. Always includes stock metadata.",
      schema: z.object({
        category: z.string().trim().min(1).describe("Product category (e.g., laptop, accessories)"),
        maxPrice: z
          .number()
          .finite()
          .nonnegative()
          .optional()
          .describe("Inclusive maximum price in INR"),
        minRamGB: z
          .number()
          .finite()
          .positive()
          .optional()
          .describe("Minimum RAM in GB (e.g., 16). Excludes products without RAM specs."),
      }),
    },
  );

  const checkStockTool = tool(
    async ({ productName }) => {
      console.log(`[Tool Executed] check_stock productName="${productName}"`);
      return JSON.stringify(checkStock(catalogue, productName));
    },
    {
      name: "check_stock",
      description:
        "Check current internal store inventory and availability status for a product by name.",
      schema: z.object({
        productName: z.string().trim().min(1).describe("Product name to check availability for"),
      }),
    },
  );

  // Bonus tool: deterministic combined bundle price & budget check.
  const calculateBundleTool = tool(
    async ({ items, maxBudget }) => {
      console.log(`[Tool Executed] calculate_bundle_price items=${items.length} maxBudget=${maxBudget ?? "none"}`);
      return JSON.stringify(calculateBundlePrice(catalogue, items, maxBudget));
    },
    {
      name: "calculate_bundle_price",
      description:
        "Calculate the exact combined price in INR and stock sufficiency for a bundle of store products, optionally checking against maxBudget.",
      schema: z.object({
        items: z
          .array(
            z.object({
              productName: z.string().trim().min(1),
              quantity: z.number().int().positive(),
            }),
          )
          .min(1),
        maxBudget: z.number().finite().nonnegative().optional(),
      }),
    },
  );

  return [searchProductTool, filterProductsTool, checkStockTool, calculateBundleTool];
}
