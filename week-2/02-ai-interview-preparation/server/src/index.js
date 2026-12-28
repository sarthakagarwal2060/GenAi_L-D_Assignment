import "dotenv/config";
import { connectDB } from "./config/db.js";
import { createChatModel } from "./config/llm.js";
import { createInterviewAiServices } from "./services/interview.service.js";
import InterviewProfile from "./models/InterviewProfile.js";
import PracticeSet from "./models/PracticeSet.js";
import AnswerReview from "./models/AnswerReview.js";
import { createApp } from "./app.js";

const llm = createChatModel();
const { generateQuestions, reviewAnswer } = createInterviewAiServices(llm);

const app = createApp({
  ProfileModel: InterviewProfile,
  PracticeSetModel: PracticeSet,
  ReviewModel: AnswerReview,
  generateQuestions,
  reviewAnswer,
});

try {
  await connectDB();
  const port = Number(process.env.PORT) || 8007;
  app.listen(port, () => console.log(`Interview Prep API listening on http://localhost:${port}`));
} catch (err) {
  console.error("Database startup failed:", err?.name || "UnknownError");
  process.exit(1);
}
