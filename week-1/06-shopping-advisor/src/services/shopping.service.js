import { createAgent } from "langchain";
import { products } from "../data/products.js";
import { SHOPPING_SYSTEM_PROMPT } from "../prompts/shoppingPrompt.js";
import { createCatalogueTools } from "../tools/catalogueTools.js";

export function extractFinalAgentText(result) {
  const messages = result?.messages;
  if (!Array.isArray(messages) || messages.length === 0) return "";

  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    const type = typeof msg?.getType === "function" ? msg.getType() : msg?.role;
    if (type && type !== "ai" && type !== "assistant") continue;

    if (typeof msg?.text === "string" && msg.text.trim()) return msg.text.trim();
    if (typeof msg?.content === "string" && msg.content.trim()) return msg.content.trim();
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

function logToolCalls(messages) {
  if (!Array.isArray(messages)) return;
  for (const msg of messages) {
    if (Array.isArray(msg?.tool_calls)) {
      for (const call of msg.tool_calls) {
        console.log(`[Agent Tool Call] ${call.name}`, JSON.stringify(call.args ?? {}));
      }
    }
  }
}

export function createShoppingService({ llm, searchTool }) {
  const tools = [...createCatalogueTools(products), searchTool];

  const agent = createAgent({
    model: llm,
    tools,
    systemPrompt: SHOPPING_SYSTEM_PROMPT,
  });

  return async function chatShopping(prompt) {
    const result = await agent.invoke({
      messages: [{ role: "user", content: prompt }],
    });

    logToolCalls(result?.messages);

    const text = extractFinalAgentText(result);
    if (!text) {
      throw new Error("Agent returned an empty response");
    }
    return text;
  };
}
