import mongoose from "mongoose";

const interviewProfileSchema = new mongoose.Schema(
  {
    role: { type: String, required: true, trim: true, maxlength: 120 },
    experienceLevel: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      required: true,
    },
    topics: {
      type: [String],
      required: true,
      validate: (v) =>
        Array.isArray(v) && v.length > 0 && v.every((t) => typeof t === "string" && t.trim().length > 0),
    },
  },
  { timestamps: true },
);

export default mongoose.model("InterviewProfile", interviewProfileSchema);
