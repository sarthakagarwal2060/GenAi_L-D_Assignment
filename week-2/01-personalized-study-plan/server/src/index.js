import "dotenv/config";
import { connectDB } from "./config/db.js";
import { createChatModel } from "./config/llm.js";
import { createPlannerService } from "./services/planner.service.js";
import StudyGoal from "./models/StudyGoal.js";
import StudyPlan from "./models/StudyPlan.js";
import { createApp } from "./app.js";

const llm = createChatModel();
const generateStudyPlan = createPlannerService(llm);

const app = createApp({
  GoalModel: StudyGoal,
  PlanModel: StudyPlan,
  generateStudyPlan,
});

try {
  await connectDB();
  const port = Number(process.env.PORT) || 8006;
  app.listen(port, () => console.log(`StudyPilot API listening on http://localhost:${port}`));
} catch (err) {
  console.error("Database startup failed:", err?.name || "UnknownError");
  process.exit(1);
}
