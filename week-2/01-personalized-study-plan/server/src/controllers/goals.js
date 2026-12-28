import mongoose from "mongoose";
import StudyGoal from "../models/StudyGoal.js";
import StudyPlan from "../models/StudyPlan.js";

function pickGoalFields(body = {}) {
  const { subject, topics, deadline, hoursPerDay, proficiency, status } = body;
  return Object.fromEntries(
    Object.entries({ subject, topics, deadline, hoursPerDay, proficiency, status }).filter(
      ([, v]) => v !== undefined,
    ),
  );
}

export async function listGoals(_req, res) {
  res.json(await StudyGoal.find().sort({ createdAt: -1 }));
}

export async function createGoal(req, res) {
  const goal = await StudyGoal.create(pickGoalFields(req.body));
  res.status(201).json(goal);
}

export async function updateGoal(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid goal ID" });
  }
  const goal = await StudyGoal.findByIdAndUpdate(req.params.id, pickGoalFields(req.body), {
    new: true,
    runValidators: true,
  });
  if (!goal) return res.status(404).json({ error: "Goal not found" });
  res.json(goal);
}

export async function deleteGoal(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid goal ID" });
  }
  if (await StudyPlan.exists({ goalId: req.params.id })) {
    return res.status(409).json({ error: "Delete associated plans first" });
  }
  const goal = await StudyGoal.findByIdAndDelete(req.params.id);
  if (!goal) return res.status(404).json({ error: "Goal not found" });
  res.status(204).end();
}
