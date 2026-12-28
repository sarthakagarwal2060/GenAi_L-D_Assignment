/**
 * Stage 1 Demo — Stateless LLM calls (no conversation history).
 * Demonstrates why follow-ups like "simplify the previous example" fail
 * when the application only sends system + current user message.
 */
import { TUTOR_SYSTEM_PROMPT } from "../prompts/tutorPrompt.js";

function buildStatelessMessages(userPrompt) {
  return [
    { role: "system", content: TUTOR_SYSTEM_PROMPT },
    { role: "user", content: userPrompt },
  ];
}

const turns = [
  "My preferred language is JavaScript. Explain closures briefly.",
  "Which language did I just say I prefer, and simplify the previous example?",
];

console.log("=== STAGE 1: STATELESS REQUEST PAYLOADS ===");
for (const [i, prompt] of turns.entries()) {
  const payload = buildStatelessMessages(prompt);
  console.log(`\nTurn ${i + 1} messages sent to LLM:`, JSON.stringify(payload, null, 2));
}
console.log("\nObservation: Turn 2 contains NO prior user/assistant messages, so the LLM cannot recall JavaScript or the previous example.");
