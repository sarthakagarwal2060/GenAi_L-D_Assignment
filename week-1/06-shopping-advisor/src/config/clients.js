import "dotenv/config";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { TavilySearch } from "@langchain/tavily";

export function createShoppingDependencies() {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const tavilyKey = process.env.TAVILY_API_KEY?.trim();

  if (!geminiKey) {
    throw new Error("Missing GEMINI_API_KEY in environment");
  }
  if (!tavilyKey) {
    throw new Error("Missing TAVILY_API_KEY in environment");
  }

  const llm = new ChatGoogleGenerativeAI({
    model: process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash",
    apiKey: geminiKey,
    temperature: 0.2,
    maxRetries: 2,
  });

  const searchTool = new TavilySearch({
    maxResults: 5,
    topic: "general",
    searchDepth: "basic",
    tavilyApiKey: tavilyKey,
  });

  return { llm, searchTool };
}
