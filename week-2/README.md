# Week 2 Assignments — Full-Stack MERN AI Applications

Three MERN applications integrating LangChain Gemini, separated prompt modules, reusable AI services, Mongoose persistence, and React 19 + Vite UIs.

| # | Folder | Project | Core Concept |
| --- | --- | --- | --- |
| 01 | [01-personalized-study-plan](01-personalized-study-plan/README.md) | StudyPilot AI extension | Dynamic prompts, `POST /api/plans/preview` & `confirm`, stale-preview `409` guard |
| 02 | [02-ai-interview-preparation](02-ai-interview-preparation/README.md) | Interview Prep Workspace | Multiple AI services (`InterviewProfile`, `PracticeSet`, `AnswerReview`) |
| 03 | [03-ai-project-reviewer](03-ai-project-reviewer/README.md) | Project Review Dashboard | Rubric-grounded draft reviews & explicit human approval (`409` on double approval) |

## Running Any Week 2 App

Each folder contains `server/` and `client/`:

```bash
# Terminal 1 — backend
cd server
cp .env.example .env
npm install
npm start

# Terminal 2 — frontend
cd client
npm install
npm run dev
```

Frontend Vite dev server proxies `/api` requests to the backend port documented in each app's `README.md`.
