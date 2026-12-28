import express from "express";

export const CONVERSATION_ID_REGEX = /^[a-zA-Z0-9_-]{1,100}$/;

export function isValidConversationId(id) {
  return typeof id === "string" && CONVERSATION_ID_REGEX.test(id);
}

export function createApp({ chat, memory }) {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/api/tutor/chat", async (req, res) => {
    const { conversationId, prompt } = req.body ?? {};

    if (!isValidConversationId(conversationId)) {
      return res.status(400).json({
        error: "conversationId must be 1-100 characters (letters, digits, hyphens, underscores)",
      });
    }
    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({ error: "prompt must be a non-empty string" });
    }

    try {
      const response = await chat(conversationId, prompt.trim());
      if (typeof response !== "string" || !response.trim()) {
        return res.status(502).json({ error: "AI service returned an empty response" });
      }
      return res.status(200).json({ conversationId, response: response.trim() });
    } catch (error) {
      console.error("Tutor chat failed:", error?.name || "UnknownError");
      return res.status(502).json({ error: "Failed to generate tutor response" });
    }
  });

  app.delete("/api/tutor/conversations/:id", (req, res) => {
    const { id } = req.params;
    if (!isValidConversationId(id)) {
      return res.status(400).json({
        error: "conversationId must be 1-100 characters (letters, digits, hyphens, underscores)",
      });
    }
    memory.clearConversation(id);
    return res.status(204).end();
  });

  app.use((err, _req, res, next) => {
    if (err?.type === "entity.parse.failed" || err?.status === 400) {
      return res.status(400).json({ error: "Invalid JSON payload" });
    }
    return next(err);
  });

  return app;
}
