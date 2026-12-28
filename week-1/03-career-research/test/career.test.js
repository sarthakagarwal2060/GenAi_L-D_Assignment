import test from "node:test";
import assert from "node:assert/strict";
import { createApp, validateCareerRequest } from "../src/app.js";
import { buildCareerProfilePrompt, CAREER_AGENT_SYSTEM_PROMPT } from "../src/prompts/careerPrompt.js";
import { extractFinalAgentText } from "../src/services/career.service.js";

async function withServer(app, fn) {
  const server = app.listen(0);
  const { port } = server.address();
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("validateCareerRequest allows empty currentSkills and bonus weeksAvailable", () => {
  const beginner = validateCareerRequest({
    targetRole: "AI Engineer",
    currentSkills: [],
    experienceLevel: "Fresher",
    location: "India",
    weeksAvailable: 6,
  });
  assert.deepEqual(beginner, {
    data: {
      targetRole: "AI Engineer",
      currentSkills: [],
      experienceLevel: "Fresher",
      location: "India",
      weeksAvailable: 6,
    },
  });

  assert.ok(
    validateCareerRequest({
      targetRole: "",
      currentSkills: ["JS"],
      experienceLevel: "Fresher",
      location: "India",
    }).error,
  );
  assert.ok(
    validateCareerRequest({
      targetRole: "Backend Developer",
      currentSkills: "JS",
      experienceLevel: "Fresher",
      location: "India",
    }).error,
  );
  assert.ok(
    validateCareerRequest({
      targetRole: "Backend Developer",
      currentSkills: ["JS"],
      experienceLevel: "Fresher",
      location: "India",
      weeksAvailable: 0,
    }).error,
  );
});

test("buildCareerProfilePrompt handles empty skills and system prompt enforces grounding", () => {
  const prompt = buildCareerProfilePrompt({
    targetRole: "AI Engineer",
    currentSkills: [],
    experienceLevel: "Fresher",
    location: "Bangalore",
    weeksAvailable: 4,
  });
  assert.match(prompt, /None listed \(beginner\)/);
  assert.match(prompt, /Bangalore/);
  assert.match(CAREER_AGENT_SYSTEM_PROMPT, /Do NOT fabricate vacancies/);
  assert.match(CAREER_AGENT_SYSTEM_PROMPT, /ALWAYS call the Tavily search tool/);
});

test("extractFinalAgentText returns final AI message text and ignores tool messages", () => {
  const result = {
    messages: [
      { role: "user", content: "Research backend jobs" },
      { role: "ai", content: "", tool_calls: [{ name: "tavily_search", args: { query: "backend" } }] },
      { role: "tool", content: '{"results":[{"url":"https://example.com"}]}' },
      { role: "ai", content: "Final roadmap with https://example.com" },
    ],
  };
  assert.equal(extractFinalAgentText(result), "Final roadmap with https://example.com");
});

test("POST /career/analyze enforces 400, 200, and 502 contracts", async () => {
  let called = 0;
  const app = createApp({
    analyzeCareer: async (profile) => {
      called += 1;
      return `Roadmap for ${profile.targetRole} in ${profile.location}`;
    },
  });

  await withServer(app, async (base) => {
    const bad = await fetch(`${base}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentSkills: ["Node.js"], experienceLevel: "Fresher", location: "India" }),
    });
    assert.equal(bad.status, 400);
    assert.equal(called, 0);

    const ok = await fetch(`${base}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetRole: "Backend Developer",
        currentSkills: ["JavaScript", "Node.js", "Express", "MongoDB"],
        experienceLevel: "Fresher",
        location: "India",
      }),
    });
    assert.equal(ok.status, 200);
    const body = await ok.json();
    assert.deepEqual(Object.keys(body), ["response"]);
    assert.match(body.response, /Backend Developer/);
  });

  const failApp = createApp({
    analyzeCareer: async () => {
      throw new Error("Tavily unreachable");
    },
  });
  await withServer(failApp, async (base) => {
    const res = await fetch(`${base}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetRole: "Backend Developer",
        currentSkills: [],
        experienceLevel: "Fresher",
        location: "India",
      }),
    });
    assert.equal(res.status, 502);
  });
});
