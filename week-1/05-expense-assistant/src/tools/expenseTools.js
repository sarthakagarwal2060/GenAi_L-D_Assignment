import { tool } from "langchain";
import { z } from "zod";
import {
  getTotalExpenses,
  getCategoryExpenses,
  getExpenseBreakdown,
  getBudgetStatus,
  addExpenseRecord,
} from "../services/expenseLogic.js";

export function createExpenseTools(expenseList, budget) {
  const getTotalExpensesTool = tool(
    async () => {
      console.log("[Tool Executed] get_total_expenses {}");
      return JSON.stringify(getTotalExpenses(expenseList));
    },
    {
      name: "get_total_expenses",
      description: "Calculate the total expenditure in INR across all recorded expenses.",
      schema: z.object({}),
    },
  );

  const getCategoryExpensesTool = tool(
    async ({ category }) => {
      console.log(`[Tool Executed] get_category_expenses category="${category}"`);
      return JSON.stringify(getCategoryExpenses(expenseList, category));
    },
    {
      name: "get_category_expenses",
      description:
        "Calculate total spending in INR for a specific expense category (e.g., food, travel, shopping, entertainment, utilities). Returns found: false for unrecorded categories.",
      schema: z.object({
        category: z.string().trim().min(1).describe("Expense category name to look up"),
      }),
    },
  );

  const getExpenseBreakdownTool = tool(
    async () => {
      console.log("[Tool Executed] get_expense_breakdown {}");
      return JSON.stringify(getExpenseBreakdown(expenseList));
    },
    {
      name: "get_expense_breakdown",
      description:
        "Return spending grouped by category in INR, ranked from highest to lowest, including the highest spending category and overall total.",
      schema: z.object({}),
    },
  );

  const getBudgetStatusTool = tool(
    async ({ proposedAmount }) => {
      console.log(
        `[Tool Executed] get_budget_status proposedAmount=${proposedAmount ?? "none"}`,
      );
      return JSON.stringify(getBudgetStatus(expenseList, budget, proposedAmount));
    },
    {
      name: "get_budget_status",
      description:
        "Return the monthly budget, total spent, and remaining balance in INR. Optionally pass proposedAmount to check deterministically whether a new purchase fits within the remaining budget.",
      schema: z.object({
        proposedAmount: z
          .number()
          .finite()
          .nonnegative()
          .optional()
          .describe("Optional proposed expense amount in INR to test against the remaining budget"),
      }),
    },
  );

  // Bonus tool: enforces explicit authorization in application logic.
  const addExpenseTool = tool(
    async ({ category, amount, authorized }) => {
      console.log(
        `[Tool Executed] add_expense category="${category}" amount=${amount} authorized=${authorized}`,
      );
      return JSON.stringify(addExpenseRecord(expenseList, { category, amount, authorized }));
    },
    {
      name: "add_expense",
      description:
        "Bonus tool to add a new in-memory expense record in INR. Only set authorized=true when the user explicitly instructed to add the expense.",
      schema: z.object({
        category: z.string().trim().min(1).describe("Expense category"),
        amount: z
          .number()
          .finite()
          .min(0.01)
          .describe("Positive expense amount in INR"),
        authorized: z.boolean().describe("Must be true only after explicit user confirmation"),
      }),
    },
  );

  return [
    getTotalExpensesTool,
    getCategoryExpensesTool,
    getExpenseBreakdownTool,
    getBudgetStatusTool,
    addExpenseTool,
  ];
}
