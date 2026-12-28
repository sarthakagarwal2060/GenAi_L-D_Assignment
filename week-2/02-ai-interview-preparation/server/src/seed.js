import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import InterviewProfile from "./models/InterviewProfile.js";

await connectDB();

const profiles = await InterviewProfile.insertMany([
  {
    role: "Frontend Developer",
    experienceLevel: "Intermediate",
    topics: ["JavaScript", "React", "Browser APIs"],
  },
  {
    role: "Backend Engineer",
    experienceLevel: "Advanced",
    topics: ["Node.js", "Distributed Systems", "MongoDB Indexing"],
  },
]);

console.log(
  "Seeded profiles:",
  profiles.map((p) => ({ id: String(p._id), role: p.role, level: p.experienceLevel })),
);
await mongoose.disconnect();
