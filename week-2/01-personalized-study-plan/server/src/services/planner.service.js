import {
  STUDY_PLANNER_SYSTEM_PROMPT,
  buildStudyPlannerPrompt,
} from "../prompts/planGenerationPrompt.js";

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

export function createPlannerService(llm) {
  return async function generateStudyPlan(goal, days, availableHours) {
    const prompt = buildStudyPlannerPrompt(goal, days, availableHours);
    const messages = [
      { role: "system", content: STUDY_PLANNER_SYSTEM_PROMPT },
      { role: "user", content: prompt },
    ];
    const result = await llm.invoke(messages);
    const generatedPlan = extractText(result);
    if (!generatedPlan) {
      throw new Error("AI returned an empty study plan");
    }
    return generatedPlan;
  };
}
