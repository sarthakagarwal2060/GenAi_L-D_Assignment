import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import Rubric from "./models/Rubric.js";
import Submission from "./models/Submission.js";

await connectDB();

const rubric = await Rubric.create({
  title: "Express REST API Mini-Project Rubric",
  assignmentInstructions:
    "Build a Node/Express API with input validation, error handling, and clean modular code.",
  criteria: [
    { name: "Functionality", description: "Required endpoints work cleanly with accurate JSON contracts." },
    { name: "Validation", description: "Rejects missing, malformed, or out-of-range inputs with HTTP 400." },
    { name: "Error handling", description: "Catches failures cleanly without leaking stack traces." },
    { name: "Code organization", description: "Separates routes, controllers, services, and data." },
  ],
});

const submission = await Submission.create({
  rubricId: rubric._id,
  projectName: "Synthetic Task Tracker API",
  summary: "Implemented POST and GET endpoints with basic validation and try/catch error handling.",
  codeExcerpt: `app.post("/tasks", (req, res) => {\n  if (!req.body?.title?.trim()) return res.status(400).json({ error: "title required" });\n  res.status(201).json({ title: req.body.title.trim() });\n});`,
  status: "pending",
});

console.log("Seeded rubric:", String(rubric._id), "and submission:", String(submission._id));
await mongoose.disconnect();
