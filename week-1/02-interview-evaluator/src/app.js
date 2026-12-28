import express from "express";

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

export function validateEvaluationRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object" };
  }

  const { topic, difficulty, question, candidateAnswer, referenceAnswer } = body;

  for (const [field, value] of [
    ["topic", topic],
    ["difficulty", difficulty],
    ["question", question],
    ["candidateAnswer", candidateAnswer],
  ]) {
    if (!isNonEmptyString(value)) {
      return { error: `${field} must be a non-empty string` };
    }
  }

  if (referenceAnswer !== undefined && typeof referenceAnswer !== "string") {
    return { error: "referenceAnswer must be a string when provided" };
  }

  return {
    data: {
      topic: topic.trim(),
      difficulty: difficulty.trim(),
      question: question.trim(),
      candidateAnswer: candidateAnswer.trim(),
      ...(referenceAnswer?.trim() ? { referenceAnswer: referenceAnswer.trim() } : {}),
    },
  };
}

export function createApp({ evaluateAnswer }) {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/interview/evaluate", async (req, res) => {
    const validation = validateEvaluationRequest(req.body);
    if (validation.error) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const response = await evaluateAnswer(validation.data);
      if (typeof response !== "string" || !response.trim()) {
        return res.status(502).json({ error: "AI service returned an empty response" });
      }
      return res.status(200).json({ response: response.trim() });
    } catch (error) {
      console.error("Interview evaluation failed:", error?.name || "UnknownError");
      return res.status(502).json({ error: "Failed to evaluate interview answer" });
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
