# Assignment 02 — AI Interview Feedback System

Express 5 + LangChain backend evaluating technical interview answers against a clear rubric using `ChatGoogleGenerativeAI` and `llm.invoke()`. Includes the bonus optional `referenceAnswer` field.

## Setup & Run

```bash
cp .env.example .env
# Set GEMINI_API_KEY (and optionally GEMINI_MODEL)
npm install
npm start
```

Run automated tests:

```bash
npm test
```

## API Contract

### `POST /interview/evaluate`

Request:
```json
{
  "topic": "JavaScript",
  "difficulty": "beginner",
  "question": "What is a closure in JavaScript?",
  "candidateAnswer": "A closure is when a function is inside another function.",
  "referenceAnswer": "Optional expected answer for rubric comparison"
}
```

Response (`200 OK`):
```json
{
  "response": "Score: 4/10\nVerdict: Partially correct\nStrengths: ...\nMissing concepts: ...\nImproved answer: ...\nFollow-up: ..."
}
```

- Candidate answers are wrapped in `<candidate_answer>` delimiters and treated strictly as untrusted data to resist prompt injection.
- Invalid or whitespace-only fields return `400`.
- Upstream errors or empty model outputs return `502`.
