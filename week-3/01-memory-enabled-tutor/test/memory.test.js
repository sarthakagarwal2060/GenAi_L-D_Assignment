import test from "node:test";
import assert from "node:assert/strict";
import { createMemoryService } from "../src/services/memory.service.js";
import { createTutorService } from "../src/services/tutor.service.js";
import { createApp, isValidConversationId } from "../src/app.js";

async function withServer(app, fn) {
  const server = app.listen(0);
  const { port } = server.address();
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("isValidConversationId enforces 1-100 alphanumeric, hyphen, underscore pattern", () => {
  assert.equal(isValidConversationId("chat-1"), true);
  assert.equal(isValidConversationId("user_42_session"), true);
  assert.equal(isValidConversationId(""), false);
  assert.equal(isValidConversationId("bad id with spaces"), false);
  assert.equal(isValidConversationId("a".repeat(101)), false);
});

test("Map memory isolates chats, returns defensive copies, and deletes selectively", () => {
  const memory = createMemoryService();
  memory.appendTurn("chat-A", "I prefer JavaScript", "Noted: JavaScript.");
  memory.appendTurn("chat-B", "I prefer Python", "Noted: Python.");

  const historyA = memory.getHistory("chat-A");
  historyA.push({ role: "user", content: "mutated" });
  assert.equal(memory.getHistory("chat-A").length, 2);

  assert.equal(memory.getHistory("chat-B")[0].content, "I prefer Python");

  memory.clearConversation("chat-A");
  assert.deepEqual(memory.getHistory("chat-A"), []);
  assert.equal(memory.getHistory("chat-B").length, 2);
});

test("tutor service sends system + history + current prompt once, and skips write on failure", async () => {
  const memory = createMemoryService();
  const capturedCalls = [];
  let failNext = false;

  const llm = {
    invoke: async (messages) => {
      capturedCalls.push(messages);
      if (failNext) throw new Error("Provider error");
      return { text: `Echo #${capturedCalls.length}` };
    },
  };
  const chat = createTutorService({ llm, memory });

  await chat("chat-1", "My preferred language is JavaScript");
  await chat("chat-1", "Which language do I prefer?");

  // Turn 2 should contain: system, user1, assistant1, user2 (current prompt once!)
  assert.equal(capturedCalls[1].length, 4);
  assert.equal(capturedCalls[1][0].role, "system");
  assert.equal(capturedCalls[1][1].content, "My preferred language is JavaScript");
  assert.equal(capturedCalls[1][2].content, "Echo #1");
  assert.equal(capturedCalls[1][3].content, "Which language do I prefer?");

  // Failed turn must NOT modify stored history
  failNext = true;
  await assert.rejects(() => chat("chat-1", "This fails"));
  assert.equal(memory.getHistory("chat-1").length, 4);
});

test("HTTP API handles 400, 200, 502, and DELETE 204", async () => {
  const memory = createMemoryService();
  const app = createApp({
    memory,
    chat: createTutorService({
      memory,
      llm: {
        invoke: async (msgs) => {
          const last = msgs.at(-1).content;
          if (last === "boom") throw new Error("upstream");
          return { text: `Reply to: ${last}` };
        },
      },
    }),
  });

  await withServer(app, async (base) => {
    const bad = await fetch(`${base}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: "bad id!", prompt: "Hi" }),
    });
    assert.equal(bad.status, 400);

    const ok = await fetch(`${base}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: "chat-A", prompt: "Explain closures" }),
    });
    assert.equal(ok.status, 200);
    assert.deepEqual(await ok.json(), {
      conversationId: "chat-A",
      response: "Reply to: Explain closures",
    });

    const fail = await fetch(`${base}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: "chat-A", prompt: "boom" }),
    });
    assert.equal(fail.status, 502);
    assert.equal(memory.getHistory("chat-A").length, 2);

    const del = await fetch(`${base}/api/tutor/conversations/chat-A`, { method: "DELETE" });
    assert.equal(del.status, 204);
    assert.equal(memory.getHistory("chat-A").length, 0);
  });
});
