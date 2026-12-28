import {
  INTERVIEWER_SYSTEM_PROMPT,
  buildPracticeSetPrompt,
} from "../prompts/interviewerPrompt.js";
import {
  EVALUATOR_SYSTEM_PROMPT,
  buildAnswerReviewPrompt,
} from "../prompts/evaluatorPrompt.js";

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

export function createInterviewAiServices(llm) {
  async function generateQuestions(profile, questionCount) {
    const result = await llm.invoke([
      { role: "system", content: INTERVIEWER_SYSTEM_PROMPT },
      { role: "user", content: buildPracticeSetPrompt(profile, questionCount) },
    ]);
    const text = extractText(result);
    if (!text) throw new Error("Empty question set returned by model");
    return text;
  }

  async function reviewAnswer(profile, question, answer, rubricType = "conceptual") {
    const result = await llm.invoke([
      { role: "system", content: EVALUATOR_SYSTEM_PROMPT },
      { role: "user", content: buildAnswerReviewPrompt(profile, question, answer, rubricType) },
    ]);
    const text = extractText(result);
    if (!text) throw new Error("Empty feedback returned by model");
    return text;
  }

  return { generateQuestions, reviewAnswer };
}
