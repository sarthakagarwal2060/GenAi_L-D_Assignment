import express from "express";
import cors from "cors";
import { createInterviewControllers } from "./controllers/interview.js";

export function createApp(deps) {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5174" }));
  app.use(express.json({ limit: "100kb" }));

  const c = createInterviewControllers(deps);

  app.get("/", (_req, res) => res.json({ message: "Interview Preparation API is running" }));
  app.post("/api/profiles", c.createProfile);
  app.get("/api/profiles", c.listProfiles);
  app.post("/api/practice/generate", c.generatePracticeSet);
  app.post("/api/practice/review", c.submitAnswerReview);
  app.get("/api/profiles/:id/reviews", c.listProfileReviews);

  app.use((_req, res) => res.status(404).json({ error: "Route not found" }));
  app.use((err, _req, res, _next) => {
    if (err.name === "ValidationError" || err.name === "CastError" || err.status === 400) {
      return res.status(400).json({ error: err.message });
    }
    return res.status(500).json({ error: "Server error" });
  });

  return app;
}
