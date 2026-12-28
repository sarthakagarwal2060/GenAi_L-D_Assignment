# Assignment 04 — AI University Helpdesk Agent

Express 5 agent with a single custom LangChain tool (`get_university_information`) validated with Zod. Policy facts are **not** embedded in the system prompt, ensuring the model calls the tool to retrieve internal university data. No Tavily search is used.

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

## API Contract

### `POST /helpdesk/chat`

Request:
```json
{ "prompt": "What happens if my attendance is 70%?" }
```

Response (`200 OK`):
```json
{ "response": "The university requires at least 75% attendance. Your attendance of 70% is below the threshold. Contact academic administration for guidance." }
```

Tool executions are logged on the server terminal as `[Tool Executed] get_university_information topic="..."`.
