import express from "express";
import cors from "cors";
import goalsRouter from "./routes/goals.js";
import { createPlansRouter } from "./routes/plans.js";
import { createAiPlanHandlers } from "./controllers/ai.js";

export function createApp({ GoalModel, PlanModel, generateStudyPlan, isValidId }) {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
  app.use(express.json({ limit: "100kb" }));

  const aiPlanHandlers = createAiPlanHandlers({
    GoalModel,
    PlanModel,
    generateStudyPlan,
    isValidId,
  });

  app.get("/", (_req, res) => res.json({ message: "StudyPilot API is running" }));
  app.use("/api/goals", goalsRouter);
  app.use("/api/plans", createPlansRouter(aiPlanHandlers));

  app.use((_req, res) => res.status(404).json({ error: "Route not found" }));
  app.use((err, _req, res, _next) => {
    if (err.name === "ValidationError" || err.name === "CastError" || err.status === 400) {
      return res.status(400).json({ error: err.message });
    }
    console.error("Server error:", err?.name || "UnknownError");
    return res.status(500).json({ error: "Server error" });
  });

  return app;
}
