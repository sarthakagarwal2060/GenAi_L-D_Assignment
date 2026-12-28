import test from "node:test";
import assert from "node:assert/strict";
import { createMemoryService } from "../src/services/memory.service.js";
import { createApp } from "../src/app.js";

test("UUID conversations stay completely isolated in Map backend", async () => {
  const memory = createMemoryService();
  const seen = [];
  const app = createApp({
    memory,
    llm: {
      invoke: async (messages) => {
        seen.push(messages);
        return { text: `ok-${seen.length}` };
      },
    },
  });
  const server = app.listen(0);
  const { port } = server.address();
  try {
    const idA = crypto.randomUUID();
    const idB = crypto.randomUUID();

    await fetch(`http://127.0.0.1:${port}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: idA, prompt: "Chat A secret" }),
    });
    await fetch(`http://127.0.0.1:${port}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: idB, prompt: "Chat B question" }),
    });

    assert.equal(seen[1].length, 2); // system + Chat B only (zero A history!)
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
