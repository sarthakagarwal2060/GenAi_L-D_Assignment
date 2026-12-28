# Assignment 05 — AI Smart Expense Assistant

Express 5 multi-tool agent with deterministic JavaScript calculations wrapped in Zod-validated LangChain custom tools. Includes the optional `proposedAmount` check on `get_budget_status` and the bonus `add_expense` tool gated by explicit authorization (`authorized: true`).

## Setup & Run

```bash
cp .env.example .env
# Set GEMINI_API_KEY
npm install
npm start
```

Run automated tests:

```bash
npm test
```

## Tools Registered

| Tool | Purpose |
| --- | --- |
| `get_total_expenses` | Total expenditure in INR |
| `get_category_expenses` | Spending for a specific category (returns `found: false` if unrecorded) |
| `get_expense_breakdown` | Ranked category breakdown + highest category |
| `get_budget_status` | Budget, total spent, remaining balance, and optional `proposedAmount` check |
| `add_expense` (bonus) | Adds in-memory expense only when `authorized === true` and `amount > 0` |

## API Contract

`POST /expenses/chat` — body `{ "prompt": "..." }` → `200 OK` `{ "response": "..." }`.
