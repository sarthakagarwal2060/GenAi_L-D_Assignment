import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import StudyGoal from "./models/StudyGoal.js";

await connectDB();

const deadline = new Date();
deadline.setUTCHours(0, 0, 0, 0);
deadline.setUTCDate(deadline.getUTCDate() + 4);

const goal = await StudyGoal.create({
  subject: "React",
  topics: ["Hooks", "Routing", "Redux"],
  deadline,
  hoursPerDay: 1.5,
  proficiency: "Beginner",
  status: "active",
});

console.log("Seeded synthetic StudyGoal:", {
  id: String(goal._id),
  subject: goal.subject,
  deadline: goal.deadline.toISOString().split("T")[0],
  hoursPerDay: goal.hoursPerDay,
  proficiency: goal.proficiency,
});

await mongoose.disconnect();
