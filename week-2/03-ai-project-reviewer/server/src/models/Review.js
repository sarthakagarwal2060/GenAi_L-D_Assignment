import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    submissionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Submission",
      required: true,
      index: true,
    },
    draftFeedback: { type: String, required: true, trim: true, maxlength: 30000 },
    finalFeedback: { type: String, default: null, maxlength: 30000 },
    status: {
      type: String,
      enum: ["draft", "approved"],
      default: "draft",
    },
    approvedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export default mongoose.model("Review", reviewSchema);
