import { TUTOR_SYSTEM_PROMPT } from "../prompts/tutorPrompt.js";

function extractText(result) {
  if (!result) return "";
  if (typeof result.text === "string" && result.text.trim()) return result.text.trim();
  if (typeof result.content === "string") return result.content.trim();
  if (Array.isArray(result.content)) {
    return result.content
      .map((part) => (typeof part === "string" ? part : part?.text || ""))
      .join("")
      .trim();
  }
  return "";
}

export function createTutorService({ llm, memory }) {
  return async function chat(conversationId, userPrompt) {
    const history = memory.getHistory(conversationId);

    // System prompt stays separate; current userPrompt appears EXACTLY once.
    const messages = [
      { role: "system", content: TUTOR_SYSTEM_PROMPT },
      ...history,
      { role: "user", content: userPrompt },
    ];

    const result = await llm.invoke(messages);
    const response = extractText(result);

    if (!response) {
      throw new Error("AI returned an empty response");
    }

    // Store both messages ONLY after a successful non-empty response.
    memory.appendTurn(conversationId, userPrompt, response);

    return response;
  };
}
