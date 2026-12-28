import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { TavilySearch } from "@langchain/tavily";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../../../.env") });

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
    model: process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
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
