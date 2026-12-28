import { Router } from "express";
import { listPlans, getPlan, createPlan, updatePlan, deletePlan } from "../controllers/plans.js";

export function createPlansRouter({ previewPlan, confirmPlan }) {
  const router = Router();
  router.post("/preview", previewPlan);
  router.post("/confirm", confirmPlan);
  router.route("/").get(listPlans).post(createPlan);
  router.route("/:id").get(getPlan).patch(updatePlan).delete(deletePlan);
  return router;
}
