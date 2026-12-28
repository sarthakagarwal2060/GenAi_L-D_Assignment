import {
  REVIEWER_SYSTEM_PROMPT,
  buildReviewDraftPrompt,
} from "../prompts/reviewerPrompt.js";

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

export function createReviewerService(llm) {
  return async function generateDraftReview(rubric, submission) {
    const result = await llm.invoke([
      { role: "system", content: REVIEWER_SYSTEM_PROMPT },
      { role: "user", content: buildReviewDraftPrompt(rubric, submission) },
    ]);
    const text = extractText(result);
    if (!text) throw new Error("AI returned an empty review draft");
    return text;
  };
}
