import mongoose from "mongoose";

const criterionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
  },
  { _id: false },
);

const rubricSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    assignmentInstructions: { type: String, required: true, trim: true, maxlength: 10000 },
    criteria: {
      type: [criterionSchema],
      required: true,
      validate: (v) => Array.isArray(v) && v.length > 0,
    },
  },
  { timestamps: true },
);

export default mongoose.model("Rubric", rubricSchema);
