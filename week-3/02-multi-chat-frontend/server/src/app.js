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
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5176" }));
  app.use(express.json({ limit: "64kb" }));

  app.post("/api/tutor/chat", async (req, res) => {
    const { conversationId, prompt } = req.body ?? {};
    if (typeof conversationId !== "string" || !ID_REGEX.test(conversationId)) {
      return res.status(400).json({ error: "Invalid conversationId (1-100 letters, digits, -, _)" });
    }
    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({ error: "prompt must be a non-empty string" });
    }

    const userText = prompt.trim();
    const messages = [
      { role: "system", content: TUTOR_SYSTEM_PROMPT },
      ...memory.getHistory(conversationId),
      { role: "user", content: userText },
    ];

    try {
      const result = await llm.invoke(messages);
      const response = extractText(result);
      if (!response) return res.status(502).json({ error: "AI returned an empty response" });
      memory.appendTurn(conversationId, userText, response);
      return res.status(200).json({ conversationId, response });
    } catch (error) {
      console.error("Chat error:", error?.name || "UnknownError");
      return res.status(502).json({ error: "AI service failed" });
    }
  });

  app.delete("/api/tutor/conversations/:id", (req, res) => {
    const { id } = req.params;
    if (!ID_REGEX.test(id)) return res.status(400).json({ error: "Invalid conversationId" });
    memory.clearConversation(id);
    return res.status(204).end();
  });

  return app;
}
