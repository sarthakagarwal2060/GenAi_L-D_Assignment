import crypto from "node:crypto";
import mongoose from "mongoose";
import {
  calculateInclusiveUtcDays,
  calculateTotalHours,
} from "../services/dateValidation.js";

const MAX_PLAN_LENGTH = 50000;

export function createAiPlanHandlers({
  GoalModel,
  PlanModel,
  generateStudyPlan,
  isValidId = (id) => mongoose.isValidObjectId(id),
}) {
  async function previewPlan(req, res) {
    const { goalId } = req.body ?? {};
    if (typeof goalId !== "string" || !isValidId(goalId)) {
      return res.status(400).json({ error: "A valid goalId is required" });
    }

    let goal;
    try {
      goal = await GoalModel.findById(goalId);
    } catch (error) {
      console.error("Goal lookup failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to load study goal" });
    }

    if (!goal) {
      return res.status(404).json({ error: "Study goal not found" });
    }

    const dayResult = calculateInclusiveUtcDays(goal.deadline);
    if (dayResult.error) {
      return res.status(400).json({ error: dayResult.error });
    }

    const { days } = dayResult;
    const availableHours = calculateTotalHours(days, goal.hoursPerDay);

    let generatedPlan;
    try {
      generatedPlan = await generateStudyPlan(goal, days, availableHours);
    } catch (error) {
      console.error("Plan preview generation failed:", error?.name || "UnknownError");
      return res.status(502).json({ error: "AI service failed to generate study plan preview" });
    }

    if (typeof generatedPlan !== "string" || !generatedPlan.trim()) {
      return res.status(502).json({ error: "AI service returned an empty study plan" });
    }

    const goalVersion = new Date(goal.updatedAt).toISOString();
    const previewId = crypto.randomUUID();

    return res.status(200).json({
      goalId: String(goal._id),
      days,
      availableHours,
      goalVersion,
      previewId,
      generatedPlan: generatedPlan.trim(),
    });
  }

  async function confirmPlan(req, res) {
    const { goalId, goalVersion, generatedPlan, previewId } = req.body ?? {};

    if (typeof goalId !== "string" || !isValidId(goalId)) {
      return res.status(400).json({ error: "A valid goalId is required" });
    }
    if (typeof goalVersion !== "string" || !goalVersion.trim() || Number.isNaN(Date.parse(goalVersion))) {
      return res.status(400).json({ error: "A valid goalVersion ISO timestamp is required" });
    }
    if (typeof generatedPlan !== "string" || !generatedPlan.trim()) {
      return res.status(400).json({ error: "generatedPlan must be a non-empty string" });
    }
    if (generatedPlan.trim().length > MAX_PLAN_LENGTH) {
      return res.status(400).json({ error: `generatedPlan must not exceed ${MAX_PLAN_LENGTH} characters` });
    }
    if (previewId !== undefined && (typeof previewId !== "string" || !previewId.trim())) {
      return res.status(400).json({ error: "previewId must be a non-empty string when provided" });
    }

    try {
      // Bonus idempotency guard: avoid duplicating a plan if confirm is submitted twice.
      if (previewId) {
        const existing = await PlanModel.findOne({ previewId: previewId.trim() });
        if (existing) {
          return res.status(200).json(existing);
        }
      }

      const goal = await GoalModel.findById(goalId);
      if (!goal) {
        return res.status(404).json({ error: "Study goal not found" });
      }

      const dayResult = calculateInclusiveUtcDays(goal.deadline);
      if (dayResult.error) {
        return res.status(400).json({ error: dayResult.error });
      }

      const currentVersion = new Date(goal.updatedAt).toISOString();
      if (currentVersion !== goalVersion.trim()) {
        return res.status(409).json({
          error: "Study goal was modified after preview. Please generate a fresh preview.",
        });
      }

      const saved = await PlanModel.create({
        goalId: goal._id,
        title: `AI Study Plan: ${goal.subject}`.slice(0, 120),
        generatedPlan: generatedPlan.trim(),
        source: "ai",
        ...(previewId ? { previewId: previewId.trim() } : {}),
        tasks: [],
      });

      return res.status(201).json(saved);
    } catch (error) {
      if (error?.code === 11000 && previewId) {
        const existing = await PlanModel.findOne({ previewId: previewId.trim() });
        if (existing) return res.status(200).json(existing);
      }
      console.error("Plan confirmation failed:", error?.name || "UnknownError");
      return res.status(500).json({ error: "Failed to save study plan" });
    }
  }

  return { previewPlan, confirmPlan };
}
