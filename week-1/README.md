# Week 1 Assignments — SDK, LangChain, Tavily & Custom Tool Agents

Six standalone Express 5 backend applications progressing from the native Gemini SDK to multi-tool agents combining internal JavaScript business logic with external Tavily search.

| # | Folder | Endpoint | Core Concept |
| --- | --- | --- | --- |
| 01 | [01-customer-support](01-customer-support/README.md) | `POST /support/reply` | Native `@google/genai` SDK & policy-grounded prompts |
| 02 | [02-interview-evaluator](02-interview-evaluator/README.md) | `POST /interview/evaluate` | LangChain `llm.invoke()` & structured rubric evaluation |
| 03 | [03-career-research](03-career-research/README.md) | `POST /career/analyze` | `createAgent()` + `TavilySearch` web research |
| 04 | [04-university-helpdesk](04-university-helpdesk/README.md) | `POST /helpdesk/chat` | Single custom tool (`get_university_information`) with Zod |
| 05 | [05-expense-assistant](05-expense-assistant/README.md) | `POST /expenses/chat` | Multi-tool expense agent with deterministic calculations |
| 06 | [06-shopping-advisor](06-shopping-advisor/README.md) | `POST /shopping/chat` | Internal catalogue tools + external Tavily comparison |

## Common Conventions

- ES Modules (`"type": "module"`), Express 5, `dotenv`.
- Inputs validated before any LLM call (`400 Bad Request` on invalid input).
- Upstream AI errors and empty answers return `502 Bad Gateway` with generic messages.
- Agents extract only the final AI message text (never raw tool calls or tool payloads).
- User inputs and retrieved web snippets are delimited as untrusted data to resist prompt injection.
- Each folder includes `.env.example`, `.gitignore`, `README.md`, and `npm test` tests (`node --test`).
