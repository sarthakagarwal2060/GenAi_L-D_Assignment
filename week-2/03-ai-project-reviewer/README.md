# Assignment 03 — AI Project Submission Review Dashboard

MERN dashboard where instructors store grading rubrics and synthetic student submissions, request rubric-grounded AI **draft** reviews, and explicitly edit & approve final feedback before release. Supports generating additional drafts without overwriting approved reviews.

## Setup & Run

```bash
# Server
cd server
cp .env.example .env
npm install
npm run seed   # Optional: seeds mock rubric & synthetic submission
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

- `POST /api/rubrics` (`201`) / `GET /api/rubrics` (`200`)
- `POST /api/submissions` (`201`) / `GET /api/submissions` (`200`)
- `POST /api/submissions/:id/reviews` (`201`) — creates a `draft` review (never auto-approved)
- `PATCH /api/reviews/:id/approve` (`200`) — `{ finalFeedback }` marks approved and sets submission `status: "reviewed"`; repeat approval returns `409 Conflict`
- `GET /api/submissions/:id/reviews` (`200`)

## AI vs Application Responsibilities

- **AI generates:** preliminary criterion-by-criterion draft observations grounded strictly in supplied evidence (never claims to execute code or inspect external repos).
- **Application / DB enforces:** authoritative rubrics, draft vs approved state separation, explicit human approval action, `409` guard against double approval, and submission lifecycle transitions.
