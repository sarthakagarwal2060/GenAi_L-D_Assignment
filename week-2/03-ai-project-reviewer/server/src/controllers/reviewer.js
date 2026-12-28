import mongoose from "mongoose";

const MAX_TEXT = 30000;

export function createReviewerControllers({
  RubricModel,
  SubmissionModel,
  ReviewModel,
  generateDraftReview,
  isValidId = (id) => mongoose.isValidObjectId(id),
}) {
  async function createRubric(req, res) {
    const { title, assignmentInstructions, criteria } = req.body ?? {};
    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({ error: "title must be a non-empty string" });
    }
    if (typeof assignmentInstructions !== "string" || !assignmentInstructions.trim()) {
      return res.status(400).json({ error: "assignmentInstructions must be a non-empty string" });
    }
    if (
      !Array.isArray(criteria) ||
      criteria.length === 0 ||
      !criteria.every(
        (c) =>
          c &&
          typeof c.name === "string" &&
          c.name.trim() &&
          typeof c.description === "string" &&
          c.description.trim(),
      )
    ) {
      return res.status(400).json({
        error: "criteria must be a non-empty array of { name, description } objects",
      });
    }

    try {
      const rubric = await RubricModel.create({
        title: title.trim(),
        assignmentInstructions: assignmentInstructions.trim(),
        criteria: criteria.map((c) => ({ name: c.name.trim(), description: c.description.trim() })),
      });
      return res.status(201).json(rubric);
    } catch (error) {
      console.error("Create rubric failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to create rubric" });
    }
  }

  async function listRubrics(_req, res) {
    try {
      return res.status(200).json(await RubricModel.find().sort({ createdAt: -1 }));
    } catch (error) {
      console.error("List rubrics failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to list rubrics" });
    }
  }

  async function createSubmission(req, res) {
    const { rubricId, projectName, summary, codeExcerpt = "" } = req.body ?? {};
    if (typeof rubricId !== "string" || !isValidId(rubricId)) {
      return res.status(400).json({ error: "A valid rubricId is required" });
    }
    if (typeof projectName !== "string" || !projectName.trim()) {
      return res.status(400).json({ error: "projectName must be a non-empty string" });
    }
    if (typeof summary !== "string" || !summary.trim() || summary.length > 10000) {
      return res.status(400).json({ error: "summary must be a non-empty string up to 10,000 chars" });
    }
    if (typeof codeExcerpt !== "string" || codeExcerpt.length > MAX_TEXT) {
      return res.status(400).json({ error: `codeExcerpt must be a string up to ${MAX_TEXT} chars` });
    }

    try {
      const rubric = await RubricModel.findById(rubricId);
      if (!rubric) return res.status(404).json({ error: "Rubric not found" });

      const submission = await SubmissionModel.create({
        rubricId: rubric._id,
        projectName: projectName.trim(),
        summary: summary.trim(),
        codeExcerpt: codeExcerpt.trim(),
        status: "pending",
      });
      return res.status(201).json(submission);
    } catch (error) {
      console.error("Create submission failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to create submission" });
    }
  }

  async function listSubmissions(_req, res) {
    try {
      return res.status(200).json(await SubmissionModel.find().sort({ createdAt: -1 }));
    } catch (error) {
      console.error("List submissions failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to list submissions" });
    }
  }

  async function generateReview(req, res) {
    const submissionId = req.params.id;
    if (!isValidId(submissionId)) {
      return res.status(400).json({ error: "Invalid submission ID" });
    }

    let submission;
    let rubric;
    try {
      submission = await SubmissionModel.findById(submissionId);
      if (!submission) return res.status(404).json({ error: "Submission not found" });
      rubric = await RubricModel.findById(submission.rubricId);
      if (!rubric) return res.status(404).json({ error: "Associated rubric not found" });
    } catch (error) {
      console.error("Load submission/rubric failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to load submission or rubric" });
    }

    let draftFeedback;
    try {
      draftFeedback = await generateDraftReview(rubric, submission);
    } catch (error) {
      console.error("Draft review generation failed:", error?.name || "UnknownError");
      return res.status(502).json({ error: "AI service failed to generate draft review" });
    }
    if (typeof draftFeedback !== "string" || !draftFeedback.trim()) {
      return res.status(502).json({ error: "AI service returned an empty draft review" });
    }

    try {
      // Bonus: always creates a new draft document, preserving prior drafts and approved reviews.
      const review = await ReviewModel.create({
        submissionId: submission._id,
        draftFeedback: draftFeedback.trim(),
        finalFeedback: null,
        status: "draft",
        approvedAt: null,
      });
      return res.status(201).json(review);
    } catch (error) {
      console.error("Save draft review failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to save draft review" });
    }
  }

  async function approveReview(req, res) {
    const reviewId = req.params.id;
    if (!isValidId(reviewId)) {
      return res.status(400).json({ error: "Invalid review ID" });
    }
    const { finalFeedback } = req.body ?? {};
    if (typeof finalFeedback !== "string" || !finalFeedback.trim()) {
      return res.status(400).json({ error: "finalFeedback must be a non-empty string" });
    }
    if (finalFeedback.trim().length > MAX_TEXT) {
      return res.status(400).json({ error: `finalFeedback must not exceed ${MAX_TEXT} chars` });
    }

    try {
      const review = await ReviewModel.findById(reviewId);
      if (!review) return res.status(404).json({ error: "Review not found" });

      if (review.status === "approved") {
        return res.status(409).json({ error: "Review has already been approved" });
      }

      review.finalFeedback = finalFeedback.trim();
      review.status = "approved";
      review.approvedAt = new Date();
      await review.save();

      await SubmissionModel.findByIdAndUpdate(review.submissionId, { status: "reviewed" });

      return res.status(200).json(review);
    } catch (error) {
      console.error("Approve review failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to approve review" });
    }
  }

  async function listSubmissionReviews(req, res) {
    const submissionId = req.params.id;
    if (!isValidId(submissionId)) {
      return res.status(400).json({ error: "Invalid submission ID" });
    }

    try {
      const submission = await SubmissionModel.findById(submissionId);
      if (!submission) return res.status(404).json({ error: "Submission not found" });

      const reviews = await ReviewModel.find({ submissionId }).sort({ createdAt: -1 });
      return res.status(200).json(reviews);
    } catch (error) {
      console.error("List submission reviews failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to list reviews" });
    }
  }

  return {
    createRubric,
    listRubrics,
    createSubmission,
    listSubmissions,
    generateReview,
    approveReview,
    listSubmissionReviews,
  };
}
