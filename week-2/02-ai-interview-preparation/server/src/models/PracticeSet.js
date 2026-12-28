import mongoose from "mongoose";

const practiceSetSchema = new mongoose.Schema(
  {
    profileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InterviewProfile",
      required: true,
      index: true,
    },
    questionCount: { type: Number, required: true, min: 1, max: 10 },
    questionsText: { type: String, required: true, trim: true },
  },
  { timestamps: true },
);

export default mongoose.model("PracticeSet", practiceSetSchema);
