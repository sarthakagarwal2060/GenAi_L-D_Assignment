import express from "express";
import cors from "cors";
import { createReviewerControllers } from "./controllers/reviewer.js";

export function createApp(deps) {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5175" }));
  app.use(express.json({ limit: "150kb" }));

  const c = createReviewerControllers(deps);

  app.get("/", (_req, res) => res.json({ message: "Project Submission Reviewer API is running" }));
  app.post("/api/rubrics", c.createRubric);
  app.get("/api/rubrics", c.listRubrics);
  app.post("/api/submissions", c.createSubmission);
  app.get("/api/submissions", c.listSubmissions);
  app.post("/api/submissions/:id/reviews", c.generateReview);
  app.get("/api/submissions/:id/reviews", c.listSubmissionReviews);
  app.patch("/api/reviews/:id/approve", c.approveReview);

  app.use((_req, res) => res.status(404).json({ error: "Route not found" }));
  app.use((err, _req, res, _next) => {
    if (err.name === "ValidationError" || err.name === "CastError" || err.status === 400) {
      return res.status(400).json({ error: err.message });
    }
    return res.status(500).json({ error: "Server error" });
  });

  return app;
}
