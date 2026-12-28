import mongoose from "mongoose";

const submissionSchema = new mongoose.Schema(
  {
    rubricId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Rubric",
      required: true,
      index: true,
    },
    projectName: { type: String, required: true, trim: true, maxlength: 160 },
    summary: { type: String, required: true, trim: true, maxlength: 10000 },
    codeExcerpt: { type: String, default: "", maxlength: 30000 },
    status: {
      type: String,
      enum: ["pending", "reviewed"],
      default: "pending",
    },
  },
  { timestamps: true },
);

export default mongoose.model("Submission", submissionSchema);
