# Assignment 01 — Memory-Enabled Coding Tutor

Demonstrates all three progressive stages of conversation memory:
1. **Stateless calls:** `npm run demo:stateless`
2. **Global shared array (leakage risk):** `npm run demo:array`
3. **`Map`-backed per-conversation memory:** `npm start`

## Setup & Run

```bash
cp .env.example .env
# Set GEMINI_API_KEY
npm install
npm run demo:stateless
npm run demo:array
npm start
```

Run bonus `node --test` unit & HTTP tests:

```bash
npm test
```

## API Contract

- `POST /api/tutor/chat` — `{ "conversationId": "chat-1", "prompt": "..." }` → `200 { conversationId, response }`
- `DELETE /api/tutor/conversations/:id` → `204 No Content` (clears only the selected conversation)

## Known Limitations

- ID-based partitioning is **not authentication or authorization**.
- Histories live in RAM and disappear when the server restarts.
- Unbounded history growth will eventually exceed model context limits.
- Concurrent turns on the same `conversationId` can interleave without locking.
