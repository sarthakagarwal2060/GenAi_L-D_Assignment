export function getTotalExpenses(expenseList) {
  const total = expenseList.reduce((sum, item) => sum + item.amount, 0);
  return {
    currency: "INR",
    total,
    recordCount: expenseList.length,
  };
}

export function getCategoryExpenses(expenseList, category) {
  const normalized = String(category ?? "").trim().toLowerCase();
  if (!normalized) {
    return { found: false, currency: "INR", category: "", message: "Category is required." };
  }

  const matches = expenseList.filter((item) => item.category.toLowerCase() === normalized);
  if (matches.length === 0) {
    return {
      found: false,
      currency: "INR",
      category: normalized,
      amount: 0,
      message: `No recorded expenses found for category "${normalized}".`,
    };
  }

  const amount = matches.reduce((sum, item) => sum + item.amount, 0);
  return {
    found: true,
    currency: "INR",
    category: normalized,
    amount,
    transactionCount: matches.length,
  };
}

export function getExpenseBreakdown(expenseList) {
  const totalsByCategory = {};
  for (const item of expenseList) {
    const key = item.category.toLowerCase();
    totalsByCategory[key] = (totalsByCategory[key] || 0) + item.amount;
  }

  const entries = Object.entries(totalsByCategory).sort((a, b) => b[1] - a[1]);
  const highestCategory = entries.length > 0 ? { category: entries[0][0], amount: entries[0][1] } : null;
  const total = entries.reduce((sum, [, amount]) => sum + amount, 0);

  return {
    currency: "INR",
    breakdown: totalsByCategory,
    rankedCategories: entries.map(([category, amount]) => ({ category, amount })),
    highestCategory,
    total,
  };
}

export function getBudgetStatus(expenseList, budget, proposedAmount) {
  const totalSpent = expenseList.reduce((sum, item) => sum + item.amount, 0);
  const remainingBudget = budget - totalSpent;

  const status = {
    currency: "INR",
    monthlyBudget: budget,
    totalSpent,
    remainingBudget,
    isOverBudget: remainingBudget < 0,
  };

  if (proposedAmount !== undefined) {
    const projectedRemaining = remainingBudget - proposedAmount;
    status.proposedAmount = proposedAmount;
    status.canAfford = projectedRemaining >= 0;
    status.projectedRemaining = projectedRemaining;
    if (projectedRemaining < 0) {
      status.exceedsBy = Math.abs(projectedRemaining);
    }
  }

  return status;
}

export function addExpenseRecord(expenseList, { category, amount, authorized }) {
  if (authorized !== true) {
    return {
      added: false,
      message: "Explicit user authorization is required before adding an expense.",
    };
  }
  const normalizedCategory = String(category ?? "").trim().toLowerCase();
  if (!normalizedCategory) {
    return { added: false, message: "Category must be a non-empty string." };
  }
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return { added: false, message: "Amount must be a positive finite number." };
  }

  const nextId = expenseList.reduce((max, item) => Math.max(max, item.id), 0) + 1;
  const record = { id: nextId, category: normalizedCategory, amount };
  expenseList.push(record);

  return {
    added: true,
    currency: "INR",
    record,
    note: "Stored in memory only; changes reset when the server restarts.",
  };
}
