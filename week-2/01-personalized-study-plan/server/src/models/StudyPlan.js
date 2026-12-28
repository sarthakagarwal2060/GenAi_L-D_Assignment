import mongoose from "mongoose";

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 500 },
  completed: { type: Boolean, default: false },
});

const studyPlanSchema = new mongoose.Schema(
  {
    goalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StudyGoal",
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    generatedPlan: { type: String, default: "", maxlength: 50000 },
    source: { type: String, enum: ["manual", "ai"], default: "manual" },
    previewId: { type: String, default: undefined, sparse: true, unique: true },
    tasks: [taskSchema],
  },
  { timestamps: true },
);

export default mongoose.model("StudyPlan", studyPlanSchema);
