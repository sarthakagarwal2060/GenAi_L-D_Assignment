import express from "express";

export function createApp({ answerHelpdesk }) {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/helpdesk/chat", async (req, res) => {
    const { prompt } = req.body ?? {};
    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({ error: "prompt must be a non-empty string" });
    }

    try {
      const response = await answerHelpdesk(prompt.trim());
      if (typeof response !== "string" || !response.trim()) {
        return res.status(502).json({ error: "AI service returned an empty response" });
      }
      return res.status(200).json({ response: response.trim() });
    } catch (error) {
      console.error("Helpdesk agent failed:", error?.name || "UnknownError");
      return res.status(502).json({ error: "Failed to answer helpdesk query" });
    }
  });

  app.use((err, _req, res, next) => {
    if (err?.type === "entity.parse.failed" || err?.status === 400) {
      return res.status(400).json({ error: "Invalid JSON payload" });
    }
    return next(err);
  });

  return app;
}
