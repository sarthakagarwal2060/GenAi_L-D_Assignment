# Assignment 03 — AI Career Research Assistant

Express 5 agent using LangChain `createAgent()` + `TavilySearch` to research live role requirements, compare them against a student's skills and location, and output a grounded roadmap with retrieved source URLs. Includes the bonus optional `weeksAvailable` parameter (1–52).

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

## API Contract

### `POST /career/analyze`

Request:
```json
{
  "targetRole": "Backend Developer",
  "currentSkills": ["JavaScript", "Node.js", "Express", "MongoDB"],
  "experienceLevel": "Fresher",
  "location": "India",
  "weeksAvailable": 4
}
```

Response (`200 OK`):
```json
{
  "response": "1. Current market requirements...\n2. Existing strengths...\n3. Skill gaps...\n4. Four-week roadmap...\n5. Project recommendations...\n6. Source URLs..."
}
```

- `currentSkills` accepts an empty array (`[]`) for beginners.
- Only the final AI message text is returned; intermediate tool calls are logged server-side only.
- Search snippets and profile fields are treated as untrusted data.
