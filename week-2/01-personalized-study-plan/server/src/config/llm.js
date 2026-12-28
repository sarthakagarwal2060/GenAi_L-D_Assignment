import "dotenv/config";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

export function createChatModel() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY in environment");
  }
  return new ChatGoogleGenerativeAI({
    model: process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash",
    apiKey,
    temperature: 0.4,
    maxRetries: 2,
    maxOutputTokens: 4000,
  });
}
