import mongoose from "mongoose";
import StudyPlan from "../models/StudyPlan.js";
import StudyGoal from "../models/StudyGoal.js";

export async function listPlans(_req, res) {
  res.json(await StudyPlan.find().populate("goalId", "subject").sort({ createdAt: -1 }));
}

export async function getPlan(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid plan ID" });
  }
  const plan = await StudyPlan.findById(req.params.id).populate("goalId", "subject");
  if (!plan) return res.status(404).json({ error: "Plan not found" });
  res.json(plan);
}

export async function createPlan(req, res) {
  const { goalId, title, generatedPlan, tasks = [] } = req.body ?? {};
  if (!mongoose.isValidObjectId(goalId)) {
    return res.status(400).json({ error: "Invalid goal ID" });
  }
  if (!(await StudyGoal.exists({ _id: goalId }))) {
    return res.status(404).json({ error: "Goal not found" });
  }
  const plan = await StudyPlan.create({ goalId, title, generatedPlan, tasks, source: "manual" });
  res.status(201).json(plan);
}

export async function updatePlan(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid plan ID" });
  }
  const { title, generatedPlan, tasks } = req.body ?? {};
  const updates = Object.fromEntries(
    Object.entries({ title, generatedPlan, tasks }).filter(([, v]) => v !== undefined),
  );
  const plan = await StudyPlan.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  if (!plan) return res.status(404).json({ error: "Plan not found" });
  res.json(plan);
}

export async function deletePlan(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid plan ID" });
  }
  if (!(await StudyPlan.findByIdAndDelete(req.params.id))) {
    return res.status(404).json({ error: "Plan not found" });
  }
  res.status(204).end();
}
