# Assignment 06 — AI Shopping Advisor and Market Comparison Agent

Express 5 agent combining three internal catalogue tools (`search_product`, `filter_products`, `check_stock`), a bonus `calculate_bundle_price` tool, and external `TavilySearch` for market comparisons.

## Setup & Run

```bash
cp .env.example .env
# Set GEMINI_API_KEY and TAVILY_API_KEY
npm install
npm start
```

Run automated tests:

```bash
npm test
```

## Tools Registered

| Tool | Type | Purpose |
| --- | --- | --- |
| `search_product` | Custom | Exact/partial lookup in store catalogue |
| `filter_products` | Custom | Inclusive `maxPrice`, category, and safe `minRamGB` filter with stock |
| `check_stock` | Custom | Availability check (`in stock` / `out of stock`) |
| `calculate_bundle_price` (bonus) | Custom | Deterministic combined price, stock, and budget check |
| `tavily_search` | External | Market comparison when requested (never for routine store lookups) |

## API Contract

`POST /shopping/chat` — body `{ "prompt": "..." }` → `200 OK` `{ "response": "..." }`.
