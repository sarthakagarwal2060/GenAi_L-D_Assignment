import express from "express";

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

export function validateCareerRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object" };
  }

  const { targetRole, currentSkills, experienceLevel, location, weeksAvailable } = body;

  for (const [field, value] of [
    ["targetRole", targetRole],
    ["experienceLevel", experienceLevel],
    ["location", location],
  ]) {
    if (!isNonEmptyString(value)) {
      return { error: `${field} must be a non-empty string` };
    }
  }

  if (
    !Array.isArray(currentSkills) ||
    !currentSkills.every((skill) => typeof skill === "string" && skill.trim().length > 0)
  ) {
    return { error: "currentSkills must be an array of non-empty strings (empty array allowed)" };
  }

  let validatedWeeks;
  if (weeksAvailable !== undefined) {
    if (
      typeof weeksAvailable !== "number" ||
      !Number.isInteger(weeksAvailable) ||
      weeksAvailable < 1 ||
      weeksAvailable > 52
    ) {
      return { error: "weeksAvailable must be an integer between 1 and 52" };
    }
    validatedWeeks = weeksAvailable;
  }

  return {
    data: {
      targetRole: targetRole.trim(),
      currentSkills: currentSkills.map((s) => s.trim()),
      experienceLevel: experienceLevel.trim(),
      location: location.trim(),
      ...(validatedWeeks !== undefined ? { weeksAvailable: validatedWeeks } : {}),
    },
  };
}

export function createApp({ analyzeCareer }) {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/career/analyze", async (req, res) => {
    const validation = validateCareerRequest(req.body);
    if (validation.error) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const response = await analyzeCareer(validation.data);
      if (typeof response !== "string" || !response.trim()) {
        return res.status(502).json({ error: "AI service returned an empty response" });
      }
      return res.status(200).json({ response: response.trim() });
    } catch (error) {
      console.error("Career analysis failed:", error?.name || "UnknownError");
      return res.status(502).json({ error: "Failed to complete career research" });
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
