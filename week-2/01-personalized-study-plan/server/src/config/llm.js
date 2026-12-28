import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../../../../.env") });

export function createChatModel() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY in environment");
  }
  return new ChatGoogleGenerativeAI({
    model: process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
    apiKey,
    temperature: 0.4,
    maxRetries: 2,
    maxOutputTokens: 4000,
  });
}
