import "dotenv/config";
import { connectDB } from "./config/db.js";
import { createChatModel } from "./config/llm.js";
import { createReviewerService } from "./services/reviewer.service.js";
import Rubric from "./models/Rubric.js";
import Submission from "./models/Submission.js";
import Review from "./models/Review.js";
import { createApp } from "./app.js";

const llm = createChatModel();
const generateDraftReview = createReviewerService(llm);

const app = createApp({
  RubricModel: Rubric,
  SubmissionModel: Submission,
  ReviewModel: Review,
  generateDraftReview,
});

try {
  await connectDB();
  const port = Number(process.env.PORT) || 8008;
  app.listen(port, () => console.log(`Project Reviewer API listening on http://localhost:${port}`));
} catch (err) {
  console.error("Database startup failed:", err?.name || "UnknownError");
  process.exit(1);
}
