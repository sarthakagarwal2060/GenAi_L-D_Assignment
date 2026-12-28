# Assignment 01 — Personalized AI Study Plan Generator (StudyPilot Extension)

Extends StudyPilot AI with a **preview → review/edit → confirm** workflow so students never persist unwanted drafts and stale previews are rejected with `409 Conflict`. Includes the bonus `previewId` idempotency guard.

## Setup & Run

```bash
# Server
cd server
cp .env.example .env
# Set MONGO_URI and GEMINI_API_KEY
npm install
npm run seed   # Optional: inserts synthetic React goal (+4 days, 1.5 hrs/day, Beginner)
npm start

# Client (new terminal)
cd client
npm install
npm run dev
```

Run backend unit/route tests:

```bash
cd server && npm test
```

## API Endpoints

- `POST /api/plans/preview` — `{ "goalId": "<ObjectId>" }` → `200 { goalId, days, availableHours, goalVersion, previewId, generatedPlan }` (no DB write).
- `POST /api/plans/confirm` — `{ "goalId", "goalVersion", "generatedPlan", "previewId?" }` → `201` saved `StudyPlan` (`source: "ai"`). No second LLM call.
  - `400` malformed input, past deadline, > 30 days, blank or > 50,000-char text.
  - `404` missing goal.
  - `409` stale `goalVersion` (goal updated after preview).
  - `502` model failure or empty response.
- Standard CRUD: `/api/goals` and `/api/plans`.

## Model vs Deterministic Logic

- **JavaScript / MongoDB enforces:** inclusive UTC calendar day math, past-deadline and 30-day limits, DB-authoritative `hoursPerDay`/`deadline`, `updatedAt` concurrency check (`409`), text length limits, and `previewId` idempotency.
- **LLM generates:** day-wise pacing, topic sequencing, practical exercises, and revision notes inside the budget.
