import { buildSupportPrompt } from "../prompts/supportPrompt.js";

export function extractTextFromGeminiResponse(result) {
  if (!result) return "";
  if (typeof result.text === "string") return result.text.trim();
  const parts = result.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts)) {
    return parts
      .map((part) => (typeof part?.text === "string" ? part.text : ""))
      .join("")
      .trim();
  }
  return "";
}

export function createSupportService({ ai, model }) {
  return async function generateReply(payload) {
    const prompt = buildSupportPrompt(payload);

    const result = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        temperature: 0.3,
      },
    });

    const text = extractTextFromGeminiResponse(result);
    if (!text) {
      throw new Error("Model returned an empty response");
    }

    return text;
  };
}
