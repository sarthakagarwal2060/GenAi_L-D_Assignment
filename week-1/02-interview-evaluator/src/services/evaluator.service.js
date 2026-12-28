import {
  EVALUATOR_SYSTEM_PROMPT,
  buildEvaluationUserPrompt,
} from "../prompts/evaluatorPrompt.js";

export function extractAiMessageText(aiMessage) {
  if (!aiMessage) return "";
  if (typeof aiMessage.text === "string" && aiMessage.text.trim()) {
    return aiMessage.text.trim();
  }
  const content = aiMessage.content;
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === "string" ? part : part?.text || ""))
      .join("")
      .trim();
  }
  return "";
}

export function createEvaluatorService(llm) {
  return async function evaluateAnswer(input) {
    const messages = [
      { role: "system", content: EVALUATOR_SYSTEM_PROMPT },
      { role: "user", content: buildEvaluationUserPrompt(input) },
    ];

    const aiMessage = await llm.invoke(messages);
    const text = extractAiMessageText(aiMessage);

    if (!text) {
      throw new Error("Model returned an empty evaluation");
    }

    return text;
  };
}
