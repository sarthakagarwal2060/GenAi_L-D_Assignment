import { tool } from "langchain";
import { z } from "zod";
import { universityInformation } from "../data/universityData.js";

export function lookupUniversityInformation(topic) {
  const normalized = String(topic ?? "").trim().toLowerCase();
  if (!normalized) {
    return { found: false, topic: "", message: "No topic provided." };
  }

  const exact = universityInformation.find((entry) => entry.topic.toLowerCase() === normalized);
  if (exact) {
    return { found: true, topic: exact.topic, information: exact.information };
  }

  const partial = universityInformation.find(
    (entry) =>
      entry.topic.toLowerCase().includes(normalized) ||
      normalized.includes(entry.topic.toLowerCase()),
  );
  if (partial) {
    return { found: true, topic: partial.topic, information: partial.information };
  }

  return {
    found: false,
    topic: normalized,
    message: `No university policy information found for topic "${normalized}".`,
  };
}

export const getUniversityInfoTool = tool(
  async ({ topic }) => {
    console.log(`[Tool Executed] get_university_information topic="${topic}"`);
    const result = lookupUniversityInformation(topic);
    return JSON.stringify(result);
  },
  {
    name: "get_university_information",
    description:
      "Retrieve official internal university policy information by topic. Available topics include: attendance, examination, fees, library, assignments, scholarship.",
    schema: z.object({
      topic: z
        .string()
        .trim()
        .min(1)
        .describe("University topic to look up (e.g., attendance, examination, fees, library, assignments, scholarship)"),
    }),
  },
);
