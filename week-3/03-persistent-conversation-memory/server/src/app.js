import express from "express";
import cors from "cors";
import { TUTOR_SYSTEM_PROMPT } from "./prompts/tutorPrompt.js";

const ID_REGEX = /^[a-zA-Z0-9_-]{1,100}$/;

function extractText(result) {
  if (!result) return "";
  if (typeof result.text === "string" && result.text.trim()) return result.text.trim();
  if (typeof result.content === "string") return result.content.trim();
  if (Array.isArray(result.content)) {
    return result.content.map((p) => (typeof p === "string" ? p : p?.text || "")).join("").trim();
  }
  return "";
}

export function createApp({ llm, memory }) {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5177" }));
  app.use(express.json({ limit: "64kb" }));

  async function handleChat(req, res) {
    const { conversationId, prompt } = req.body ?? {};
    if (typeof conversationId !== "string" || !ID_REGEX.test(conversationId)) {
      return res.status(400).json({
        error: "conversationId must be 1-100 characters (letters, digits, hyphens, underscores)",
      });
    }
    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({ error: "prompt must be a non-empty string" });
    }

    const userText = prompt.trim();

    let history;
    try {
      history = await memory.getHistory(conversationId);
    } catch (error) {
      console.error("History fetch failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to load conversation history" });
    }

    const messages = [
      { role: "system", content: TUTOR_SYSTEM_PROMPT },
      ...history,
      { role: "user", content: userText },
    ];

    let response;
    try {
      const result = await llm.invoke(messages);
      response = extractText(result);
    } catch (error) {
      console.error("LLM call failed:", error?.name || "UnknownError");
      return res.status(502).json({ error: "Failed to generate AI response" });
    }

    if (!response) {
      return res.status(502).json({ error: "AI returned an empty response" });
    }

    try {
      await memory.saveTurn(conversationId, userText, response);
    } catch (error) {
      console.error("Save turn failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to persist conversation turn" });
    }

    return res.status(200).json({ conversationId, response });
  }

  app.post("/api/ai/chat", handleChat);
  app.post("/api/tutor/chat", handleChat);

  app.get("/api/conversations", async (_req, res) => {
    try {
      const list = await memory.listConversations();
      return res.status(200).json(list);
    } catch (error) {
      console.error("List conversations failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to list conversations" });
    }
  });

  app.get("/api/conversations/:id/messages", async (req, res) => {
    const { id } = req.params;
    if (!ID_REGEX.test(id)) {
      return res.status(400).json({ error: "Invalid conversationId" });
    }

    try {
      const data = await memory.getConversationMessages(id);
      if (!data) {
        return res.status(404).json({ error: "Conversation not found" });
      }
      return res.status(200).json(data);
    } catch (error) {
      console.error("Fetch conversation messages failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to fetch conversation messages" });
    }
  });

  return app;
}
