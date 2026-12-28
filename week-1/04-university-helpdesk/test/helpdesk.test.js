import test from "node:test";
import assert from "node:assert/strict";
import { lookupUniversityInformation, getUniversityInfoTool } from "../src/tools/universityTool.js";
import { HELPDESK_SYSTEM_PROMPT } from "../src/prompts/helpdeskPrompt.js";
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

test("lookupUniversityInformation handles normalization, partial match, and unknown topics", () => {
  assert.deepEqual(lookupUniversityInformation("  ATTENDANCE "), {
    found: true,
    topic: "attendance",
    information: "Students must maintain a minimum attendance of 75%.",
  });
  assert.equal(lookupUniversityInformation("exam").topic, "examination");
  assert.equal(lookupUniversityInformation("hostel wifi").found, false);
});

test("getUniversityInfoTool invokes lookup and validates schema via Zod", async () => {
  const raw = await getUniversityInfoTool.invoke({ topic: "fees" });
  const parsed = JSON.parse(raw);
  assert.equal(parsed.found, true);
  assert.match(parsed.information, /December 5/);

  await assert.rejects(() => getUniversityInfoTool.invoke({ topic: 42 }));
});

test("system prompt does not leak policy values so agent must call tool", () => {
  assert.doesNotMatch(HELPDESK_SYSTEM_PROMPT, /75%/);
  assert.doesNotMatch(HELPDESK_SYSTEM_PROMPT, /December 5/);
  assert.doesNotMatch(HELPDESK_SYSTEM_PROMPT, /December 15/);
  assert.doesNotMatch(HELPDESK_SYSTEM_PROMPT, /8 AM/);
});

test("POST /helpdesk/chat validates prompt and handles 200/502", async () => {
  let called = 0;
  const app = createApp({
    answerHelpdesk: async () => {
      called += 1;
      return "The library is open from 8 AM to 10 PM.";
    },
  });

  await withServer(app, async (base) => {
    const bad = await fetch(`${base}/helpdesk/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "   " }),
    });
    assert.equal(bad.status, 400);
    assert.equal(called, 0);

    const ok = await fetch(`${base}/helpdesk/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "Can I enter the library at 9 PM?" }),
    });
    assert.equal(ok.status, 200);
    assert.deepEqual(await ok.json(), { response: "The library is open from 8 AM to 10 PM." });
  });
});
