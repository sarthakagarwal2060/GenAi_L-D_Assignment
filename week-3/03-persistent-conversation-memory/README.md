# Assignment 03 — Persistent AI Conversation History

Upgrades the memory service from RAM `Map` storage to MongoDB (`Conversation` and `Message` collections) with a compound index (`{ conversationId: 1, createdAt: 1, _id: 1 }`), insert-only title upsert, history retrieval endpoints, and a bonus React UI that reloads conversations after refresh.

## Setup & Run

```bash
# Server
cd server
cp .env.example .env
# Set MONGO_URI and GEMINI_API_KEY
npm install
npm start

# Client (new terminal)
cd client
npm install
npm run dev
```

Run tests:

```bash
cd server && npm test
```

## API Contract

- `POST /api/ai/chat` (alias: `POST /api/tutor/chat`) — `{ conversationId, prompt }` → `200 { conversationId, response }`
- `GET /api/conversations` — `200 [{ id, title, updatedAt }]` (most recently updated first)
- `GET /api/conversations/:id/messages` — `200 { conversationId, messages: [{ role, content }] }` (`404` if unknown)

## How History Becomes Model Context

1. Query `Message.find({ conversationId }).sort({ createdAt: 1, _id: 1 }).lean()`.
2. Project strictly to `{ role, content }` pairs (omitting MongoDB metadata).
3. Assemble `[system, ...history, { role: "user", content: userPrompt }]` (current prompt appears once).
4. Only after a non-empty LLM response, upsert `Conversation` (`$setOnInsert` title truncated to 100 chars) and `insertMany` both messages.

## Limitations

- **Non-atomic writes:** `Conversation.updateOne` and `Message.insertMany` are separate MongoDB writes; a crash between them could leave metadata without messages unless wrapped in a transaction.
- **No authentication/ownership:** Conversation IDs partition data in a local classroom setup but do not authorize access.
- **Concurrency & unbounded history:** Simultaneous turns can race, and full history is sent on every request without token-window trimming.
