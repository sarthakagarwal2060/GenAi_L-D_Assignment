# Assignment 02 — Multi-Conversation AI Chat UI

React 19 + Vite frontend paired with a `Map`-backed Express 5 server. Each new chat receives a stable UUID via `crypto.randomUUID()` so conversations stay isolated during the session.

## Setup & Run

```bash
# Server
cd server
cp .env.example .env
npm install
npm start

# Client (new terminal)
cd client
npm install
npm run dev
```

## Key Behaviour

- **UI state vs Server RAM vs LLM input:** React holds display transcripts per UUID; the server `Map` holds backend history in RAM (lost on restart); each `POST /api/tutor/chat` sends only `{ conversationId, prompt }`, and the server reconstructs `[system, ...history, user]` for Gemini.
- Sending and switching are disabled while a request is pending, and the originating UUID is captured before `fetch()`.
- Failed requests show an error alert without appending a fake assistant message.
- **Bonus:** "Hide Locally" removes only UI state, whereas "Clear Server + Local" also sends `DELETE /api/tutor/conversations/:id`.
