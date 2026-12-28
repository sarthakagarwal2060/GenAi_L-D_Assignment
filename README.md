# GenAI L&D Assignments — Batch 2028-B

Completed assignments for the [L-D_AI-Batch-2028-B](https://github.com/mrinal1224/L-D_AI-Batch-2028-B/tree/master/assignments) course, organized by week with clean separation between configuration, prompts, deterministic business logic, AI services, controllers, routes, and frontends.

## Structure

| Week | Folder | Assignments | Primary Stack |
| --- | --- | --- | --- |
| Week 1 | [week-1/](week-1/README.md) | 6 backend apps (`01`–`06`) | Node.js, Express 5, `@google/genai`, LangChain v1, `@langchain/google-genai`, `@langchain/tavily`, Zod |
| Week 2 | [week-2/](week-2/README.md) | 3 MERN full-stack apps (`01`–`03`) | React 19, Vite, Express 5, Mongoose 8, MongoDB, LangChain Gemini |
| Week 3 | [week-3/](week-3/README.md) | 3 progressive memory apps (`01`–`03`) | Array / Map memory, React UUID multi-chat UI, MongoDB persistent conversation history |

## Quick Overview

### Week 1 — SDK, LangChain, Search & Custom Tool Agents
1. [`week-1/01-customer-support`](week-1/01-customer-support/README.md) — Native Gemini SDK (`POST /support/reply`)
2. [`week-1/02-interview-evaluator`](week-1/02-interview-evaluator/README.md) — LangChain evaluator (`POST /interview/evaluate`)
3. [`week-1/03-career-research`](week-1/03-career-research/README.md) — `createAgent()` + Tavily Search (`POST /career/analyze`)
4. [`week-1/04-university-helpdesk`](week-1/04-university-helpdesk/README.md) — Single custom tool agent (`POST /helpdesk/chat`)
5. [`week-1/05-expense-assistant`](week-1/05-expense-assistant/README.md) — Multi-tool expense agent (`POST /expenses/chat`)
6. [`week-1/06-shopping-advisor`](week-1/06-shopping-advisor/README.md) — Internal tools + Tavily comparison agent (`POST /shopping/chat`)

### Week 2 — Full-Stack MERN AI Applications
1. [`week-2/01-personalized-study-plan`](week-2/01-personalized-study-plan/README.md) — StudyPilot AI extension (`POST /api/plans/preview`, `POST /api/plans/confirm`)
2. [`week-2/02-ai-interview-preparation`](week-2/02-ai-interview-preparation/README.md) — Interview prep workspace (profiles, practice sets, answer reviews)
3. [`week-2/03-ai-project-reviewer`](week-2/03-ai-project-reviewer/README.md) — Rubric-grounded project review dashboard with human approval

### Week 3 — Conversation Memory & Persistence
1. [`week-3/01-memory-enabled-tutor`](week-3/01-memory-enabled-tutor/README.md) — Stateless demo, global Array demo, and Map-backed tutor (`POST /api/tutor/chat`, `DELETE /api/tutor/conversations/:id`)
2. [`week-3/02-multi-chat-frontend`](week-3/02-multi-chat-frontend/README.md) — Map-backed backend + React UUID multi-conversation chat UI
3. [`week-3/03-persistent-conversation-memory`](week-3/03-persistent-conversation-memory/README.md) — MongoDB Conversation/Message persistence + history GET routes + React UI

## Environment Setup

Every runnable project includes a `.env.example` with placeholders. Copy it to `.env` inside that folder and fill in your credentials (never commit `.env` files):

```bash
cp .env.example .env
npm install
npm start
```

### Required Environment Variables
- `GEMINI_API_KEY`: Google Gemini API key (all assignments)
- `GEMINI_MODEL`: Optional override (defaults to `gemini-2.5-flash` or the model set in `.env`)
- `TAVILY_API_KEY`: Tavily API key (Week 1 Assignments 03 and 06)
- `MONGO_URI`: MongoDB connection string (Week 2 Assignments 01–03 and Week 3 Assignment 03)

## Automated Verification

Each backend includes unit and HTTP integration tests using Node's built-in test runner (`node --test`). Run tests inside any project with:

```bash
npm test
```

> **Note:** Automated tests verify validation, deterministic business logic, tool contracts, state transitions, and HTTP error handling using injected mocks for external AI/DB calls. To run live end-to-end tests against Gemini, Tavily, or MongoDB, configure `.env` and start the server.
