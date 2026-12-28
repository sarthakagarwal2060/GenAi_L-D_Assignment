import test from "node:test";
import assert from "node:assert/strict";
import { initialExpenses, monthlyBudget } from "../src/data/expenses.js";
import {
  getTotalExpenses,
  getCategoryExpenses,
  getExpenseBreakdown,
  getBudgetStatus,
  addExpenseRecord,
} from "../src/services/expenseLogic.js";
import { createExpenseTools } from "../src/tools/expenseTools.js";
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

test("deterministic calculations match exact assignment reference table", () => {
  assert.equal(getTotalExpenses(initialExpenses).total, 13500);
  assert.equal(getCategoryExpenses(initialExpenses, "food").amount, 2200);
  assert.equal(getCategoryExpenses(initialExpenses, "travel").amount, 1800);
  assert.equal(getCategoryExpenses(initialExpenses, "shopping").amount, 5500);
  assert.equal(getCategoryExpenses(initialExpenses, "entertainment").amount, 2200);
  assert.equal(getCategoryExpenses(initialExpenses, "utilities").amount, 1800);
  assert.equal(getCategoryExpenses(initialExpenses, "rent").found, false);

  const breakdown = getExpenseBreakdown(initialExpenses);
  assert.deepEqual(breakdown.highestCategory, { category: "shopping", amount: 5500 });
  assert.equal(breakdown.total, 13500);

  const budget = getBudgetStatus(initialExpenses, monthlyBudget);
  assert.equal(budget.remainingBudget, 6500);

  const proposed = getBudgetStatus(initialExpenses, monthlyBudget, 8000);
  assert.equal(proposed.canAfford, false);
  assert.equal(proposed.exceedsBy, 1500);
});

test("bonus addExpenseRecord requires explicit authorization and positive finite amount", () => {
  const copy = initialExpenses.map((e) => ({ ...e }));
  assert.equal(addExpenseRecord(copy, { category: "coffee", amount: 250, authorized: false }).added, false);
  assert.equal(copy.length, initialExpenses.length);

  assert.equal(addExpenseRecord(copy, { category: "coffee", amount: -10, authorized: true }).added, false);
  assert.equal(addExpenseRecord(copy, { category: "coffee", amount: 250, authorized: true }).added, true);
  assert.equal(copy.length, initialExpenses.length + 1);
  assert.equal(getTotalExpenses(copy).total, 13750);
});

test("read-only tools validate Zod schemas and do not mutate data", async () => {
  const copy = initialExpenses.map((e) => ({ ...e }));
  const tools = createExpenseTools(copy, monthlyBudget);
  const [totalTool, categoryTool, breakdownTool, budgetTool] = tools;

  assert.equal(JSON.parse(await totalTool.invoke({})).total, 13500);
  assert.equal(JSON.parse(await categoryTool.invoke({ category: "Food" })).amount, 2200);
  assert.equal(JSON.parse(await breakdownTool.invoke({})).highestCategory.category, "shopping");
  assert.equal(JSON.parse(await budgetTool.invoke({ proposedAmount: 8000 })).exceedsBy, 1500);
  assert.equal(copy.length, initialExpenses.length);
  await assert.rejects(() => categoryTool.invoke({ category: "" }));
});

test("POST /expenses/chat validates prompt and returns final response", async () => {
  const app = createApp({
    chatExpenses: async () => "Shopping is your highest category at INR 5,500.",
  });
  await withServer(app, async (base) => {
    const bad = await fetch(`${base}/expenses/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(bad.status, 400);

    const ok = await fetch(`${base}/expenses/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "Where am I spending the most?" }),
    });
    assert.equal(ok.status, 200);
    assert.deepEqual(await ok.json(), { response: "Shopping is your highest category at INR 5,500." });
  });
});
