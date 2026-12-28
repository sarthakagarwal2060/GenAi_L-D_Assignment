# Assignment 02 — AI Interview Preparation Workspace

Independent MERN workspace where candidates store interview profiles, generate tailored practice question sets, evaluate answers with separate interviewer and evaluator system prompts, and review saved feedback history. Includes the bonus rubric selector (`conceptual` vs `coding`).

## Setup & Run

```bash
# Server
cd server
cp .env.example .env
npm install
npm run seed   # Optional: seeds Frontend & Backend sample profiles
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

- `POST /api/profiles` (`201`) / `GET /api/profiles` (`200`)
- `POST /api/practice/generate` (`201`) — `{ profileId, questionCount }` (1–10)
- `POST /api/practice/review` (`201`) — `{ profileId, question, answer, rubricType? }`
- `GET /api/profiles/:id/reviews` (`200`)

## Saved Reviews vs Conversation Memory

Saving an `AnswerReview` stores a past evaluation record in MongoDB for future human reading; the LLM itself remains stateless and receives only the saved profile + current question/answer per invocation.
