import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateInclusiveUtcDays,
  calculateTotalHours,
} from "../src/services/dateValidation.js";
import { createApp } from "../src/app.js";

async function withServer(app, fn) {
  const server = app.listen(0);
  const { port } = server.address();
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("calculateInclusiveUtcDays enforces inclusive calendar days, past deadlines, and 30-day cap", () => {
  const now = new Date("2026-12-10T18:30:00.000Z");
  const today = new Date("2026-12-10T02:00:00.000Z");
  const fourDaysLater = new Date("2026-12-14T23:59:00.000Z");
  const yesterday = new Date("2026-12-09T23:59:00.000Z");
  const thirtyDaysLater = new Date("2027-01-09T00:00:00.000Z");

  assert.equal(calculateInclusiveUtcDays(today, now).days, 1);
  assert.equal(calculateInclusiveUtcDays(fourDaysLater, now).days, 5);
  assert.equal(calculateTotalHours(5, 1.5), 7.5);
  assert.ok(calculateInclusiveUtcDays(yesterday, now).error);
  assert.ok(calculateInclusiveUtcDays(thirtyDaysLater, now).error);
});

test("preview does not persist, confirm saves once, stale goalVersion returns 409, idempotency prevents duplicates", async () => {
  const deadline = new Date();
  deadline.setUTCHours(0, 0, 0, 0);
  deadline.setUTCDate(deadline.getUTCDate() + 4);

  let updatedAt = new Date("2026-12-10T10:00:00.000Z");
  const savedPlans = [];
  let modelCalls = 0;

  const fakeGoal = {
    _id: "507f1f77bcf86cd799439011",
    subject: "React",
    topics: ["Hooks", "Routing", "Redux"],
    deadline,
    hoursPerDay: 1.5,
    proficiency: "Beginner",
    get updatedAt() {
      return updatedAt;
    },
  };

  const GoalModel = {
    findById: async (id) => (id === fakeGoal._id ? fakeGoal : null),
  };
  const PlanModel = {
    findOne: async ({ previewId }) => savedPlans.find((p) => p.previewId === previewId) || null,
    create: async (doc) => {
      const created = { _id: `plan-${savedPlans.length + 1}`, ...doc };
      savedPlans.push(created);
      return created;
    },
  };

  const app = createApp({
    GoalModel,
    PlanModel,
    generateStudyPlan: async (_goal, days, totalHours) => {
      modelCalls += 1;
      return `Day 1-${days} plan (${totalHours} hours total)`;
    },
  });

  await withServer(app, async (base) => {
    // 1. Preview returns plan without persisting
    const prevRes = await fetch(`${base}/api/plans/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goalId: fakeGoal._id }),
    });
    assert.equal(prevRes.status, 200);
    const preview = await prevRes.json();
    assert.equal(preview.days, 5);
    assert.equal(preview.availableHours, 7.5);
    assert.equal(savedPlans.length, 0);
    assert.equal(modelCalls, 1);

    // 2. Confirm saves plan without calling Gemini again
    const confirmRes = await fetch(`${base}/api/plans/confirm`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        goalId: fakeGoal._id,
        goalVersion: preview.goalVersion,
        previewId: preview.previewId,
        generatedPlan: preview.generatedPlan,
      }),
    });
    assert.equal(confirmRes.status, 201);
    assert.equal(savedPlans.length, 1);
    assert.equal(savedPlans[0].source, "ai");
    assert.equal(modelCalls, 1);

    // 3. Duplicate confirm with same previewId is idempotent
    const dupRes = await fetch(`${base}/api/plans/confirm`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        goalId: fakeGoal._id,
        goalVersion: preview.goalVersion,
        previewId: preview.previewId,
        generatedPlan: preview.generatedPlan,
      }),
    });
    assert.equal(dupRes.status, 200);
    assert.equal(savedPlans.length, 1);

    // 4. Stale goalVersion returns 409 Conflict
    updatedAt = new Date("2026-12-10T11:00:00.000Z");
    const staleRes = await fetch(`${base}/api/plans/confirm`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        goalId: fakeGoal._id,
        goalVersion: preview.goalVersion,
        generatedPlan: "Updated draft",
      }),
    });
    assert.equal(staleRes.status, 409);

    // 5. Invalid ID -> 400, unknown ID -> 404
    const badId = await fetch(`${base}/api/plans/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goalId: "not-an-object-id" }),
    });
    assert.equal(badId.status, 400);

    const missingId = await fetch(`${base}/api/plans/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goalId: "507f1f77bcf86cd799439099" }),
    });
    assert.equal(missingId.status, 404);
  });
});

test("empty model answer returns 502 and saves nothing", async () => {
  const deadline = new Date();
  deadline.setUTCDate(deadline.getUTCDate() + 2);
  let creates = 0;

  const app = createApp({
    GoalModel: {
      findById: async () => ({
        _id: "507f1f77bcf86cd799439011",
        subject: "React",
        topics: ["Hooks"],
        deadline,
        hoursPerDay: 2,
        proficiency: "Beginner",
        updatedAt: new Date(),
      }),
    },
    PlanModel: {
      create: async () => {
        creates += 1;
      },
    },
    generateStudyPlan: async () => "   ",
  });

  await withServer(app, async (base) => {
    const res = await fetch(`${base}/api/plans/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goalId: "507f1f77bcf86cd799439011" }),
    });
    assert.equal(res.status, 502);
    assert.equal(creates, 0);
  });
});
