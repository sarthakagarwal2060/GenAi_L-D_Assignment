import { createAgent } from "langchain";
import {
  CAREER_AGENT_SYSTEM_PROMPT,
  buildCareerProfilePrompt,
} from "../prompts/careerPrompt.js";

export function extractFinalAgentText(result) {
  const messages = result?.messages;
  if (!Array.isArray(messages) || messages.length === 0) return "";

  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    const type = typeof msg?.getType === "function" ? msg.getType() : msg?.role;
    if (type && type !== "ai" && type !== "assistant") continue;

    if (typeof msg?.text === "string" && msg.text.trim()) {
      return msg.text.trim();
    }
    if (typeof msg?.content === "string" && msg.content.trim()) {
      return msg.content.trim();
    }
    if (Array.isArray(msg?.content)) {
      const joined = msg.content
        .map((part) => (typeof part === "string" ? part : part?.text || ""))
        .join("")
        .trim();
      if (joined) return joined;
    }
  }

  return "";
}

export function logToolExecutions(messages) {
  if (!Array.isArray(messages)) return;
  for (const msg of messages) {
    if (Array.isArray(msg?.tool_calls) && msg.tool_calls.length > 0) {
      for (const call of msg.tool_calls) {
        console.log(`[Tool Executed] ${call.name}`, JSON.stringify(call.args ?? {}));
      }
    }
  }
}

export function createCareerService({ llm, searchTool }) {
  const agent = createAgent({
    model: llm,
    tools: [searchTool],
    systemPrompt: CAREER_AGENT_SYSTEM_PROMPT,
  });

  return async function analyzeCareer(profile) {
    const prompt = buildCareerProfilePrompt(profile);
    const result = await agent.invoke({
      messages: [{ role: "user", content: prompt }],
    });

    logToolExecutions(result?.messages);

    const text = extractFinalAgentText(result);
    if (!text) {
      throw new Error("Agent returned an empty response");
    }

    return text;
  };
}
