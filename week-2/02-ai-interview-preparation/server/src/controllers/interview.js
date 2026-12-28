import mongoose from "mongoose";

const LEVELS = ["Beginner", "Intermediate", "Advanced"];
const RUBRICS = ["conceptual", "coding"];

export function createInterviewControllers({
  ProfileModel,
  PracticeSetModel,
  ReviewModel,
  generateQuestions,
  reviewAnswer,
  isValidId = (id) => mongoose.isValidObjectId(id),
}) {
  async function createProfile(req, res) {
    const { role, experienceLevel, topics } = req.body ?? {};
    if (typeof role !== "string" || !role.trim()) {
      return res.status(400).json({ error: "role must be a non-empty string" });
    }
    if (!LEVELS.includes(experienceLevel)) {
      return res.status(400).json({ error: `experienceLevel must be one of: ${LEVELS.join(", ")}` });
    }
    if (!Array.isArray(topics) || topics.length === 0 || !topics.every((t) => typeof t === "string" && t.trim())) {
      return res.status(400).json({ error: "topics must be a non-empty array of strings" });
    }

    try {
      const profile = await ProfileModel.create({
        role: role.trim(),
        experienceLevel,
        topics: topics.map((t) => t.trim()),
      });
      return res.status(201).json(profile);
    } catch (error) {
      console.error("Create profile failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to create profile" });
    }
  }

  async function listProfiles(_req, res) {
    try {
      const profiles = await ProfileModel.find().sort({ createdAt: -1 });
      return res.status(200).json(profiles);
    } catch (error) {
      console.error("List profiles failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to fetch profiles" });
    }
  }

  async function generatePracticeSet(req, res) {
    const { profileId, questionCount } = req.body ?? {};
    if (typeof profileId !== "string" || !isValidId(profileId)) {
      return res.status(400).json({ error: "A valid profileId is required" });
    }
    if (
      typeof questionCount !== "number" ||
      !Number.isInteger(questionCount) ||
      questionCount < 1 ||
      questionCount > 10
    ) {
      return res.status(400).json({ error: "questionCount must be an integer between 1 and 10" });
    }

    let profile;
    try {
      profile = await ProfileModel.findById(profileId);
    } catch (error) {
      console.error("Profile lookup failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to fetch profile" });
    }
    if (!profile) return res.status(404).json({ error: "Interview profile not found" });

    let questionsText;
    try {
      questionsText = await generateQuestions(profile, questionCount);
    } catch (error) {
      console.error("Question generation failed:", error?.name || "UnknownError");
      return res.status(502).json({ error: "AI service failed to generate questions" });
    }
    if (typeof questionsText !== "string" || !questionsText.trim()) {
      return res.status(502).json({ error: "AI service returned empty questions" });
    }

    try {
      const saved = await PracticeSetModel.create({
        profileId: profile._id,
        questionCount,
        questionsText: questionsText.trim(),
      });
      return res.status(201).json(saved);
    } catch (error) {
      console.error("Save practice set failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to save practice set" });
    }
  }

  async function submitAnswerReview(req, res) {
    const { profileId, question, answer, rubricType = "conceptual" } = req.body ?? {};
    if (typeof profileId !== "string" || !isValidId(profileId)) {
      return res.status(400).json({ error: "A valid profileId is required" });
    }
    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({ error: "question must be a non-empty string" });
    }
    if (typeof answer !== "string" || !answer.trim()) {
      return res.status(400).json({ error: "answer must be a non-empty string" });
    }
    if (!RUBRICS.includes(rubricType)) {
      return res.status(400).json({ error: `rubricType must be one of: ${RUBRICS.join(", ")}` });
    }

    let profile;
    try {
      profile = await ProfileModel.findById(profileId);
    } catch (error) {
      console.error("Profile lookup failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to fetch profile" });
    }
    if (!profile) return res.status(404).json({ error: "Interview profile not found" });

    let feedback;
    try {
      feedback = await reviewAnswer(profile, question.trim(), answer.trim(), rubricType);
    } catch (error) {
      console.error("Answer review failed:", error?.name || "UnknownError");
      return res.status(502).json({ error: "AI service failed to evaluate answer" });
    }
    if (typeof feedback !== "string" || !feedback.trim()) {
      return res.status(502).json({ error: "AI service returned empty feedback" });
    }

    try {
      const saved = await ReviewModel.create({
        profileId: profile._id,
        question: question.trim(),
        answer: answer.trim(),
        rubricType,
        feedback: feedback.trim(),
      });
      return res.status(201).json(saved);
    } catch (error) {
      console.error("Save answer review failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to save answer review" });
    }
  }

  async function listProfileReviews(req, res) {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ error: "Invalid profile ID" });
    }

    try {
      const profileExists = await ProfileModel.findById(id);
      if (!profileExists) return res.status(404).json({ error: "Interview profile not found" });

      const reviews = await ReviewModel.find({ profileId: id }).sort({ createdAt: -1 });
      return res.status(200).json(reviews);
    } catch (error) {
      console.error("Fetch reviews failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to fetch reviews" });
    }
  }

  return {
    createProfile,
    listProfiles,
    generatePracticeSet,
    submitAnswerReview,
    listProfileReviews,
  };
}
