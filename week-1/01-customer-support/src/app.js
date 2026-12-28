import express from "express";
import { ALLOWED_TONES } from "./data/policies.js";

export function validateSupportRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object" };
  }

  const { customerName, complaint, tone } = body;

  if (typeof customerName !== "string" || !customerName.trim()) {
    return { error: "customerName must be a non-empty string" };
  }

  if (typeof complaint !== "string" || !complaint.trim()) {
    return { error: "complaint must be a non-empty string" };
  }

  if (typeof tone !== "string" || !tone.trim()) {
    return { error: "tone must be a non-empty string" };
  }

  const normalizedTone = tone.trim().toLowerCase();
  if (!ALLOWED_TONES.includes(normalizedTone)) {
    return {
      error: `tone must be one of: ${ALLOWED_TONES.join(", ")}`,
    };
  }

  return {
    data: {
      customerName: customerName.trim(),
      complaint: complaint.trim(),
      tone: normalizedTone,
    },
  };
}

export function createApp({ generateReply }) {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/support/reply", async (req, res) => {
    const validation = validateSupportRequest(req.body);
    if (validation.error) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const response = await generateReply(validation.data);
      if (typeof response !== "string" || !response.trim()) {
        return res.status(502).json({ error: "AI service returned an empty response" });
      }
      return res.status(200).json({ response: response.trim() });
    } catch (error) {
      console.error("Support reply generation failed:", error?.name || "UnknownError");
      return res.status(502).json({ error: "Failed to generate support reply" });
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
