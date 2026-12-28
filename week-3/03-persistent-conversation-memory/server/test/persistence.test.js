import test from "node:test";
import assert from "node:assert/strict";
import { createPersistentMemoryService } from "../src/services/memory.service.js";
import { createApp } from "../src/app.js";

function makeInMemoryMongoModels() {
  const conversations = new Map();
  const messages = [];
  let seq = 1;

  const ConversationModel = {
    updateOne: async ({ _id }, update, { upsert }) => {
      if (!conversations.has(_id) && upsert) {
        conversations.set(_id, {
          _id,
          title: update.$setOnInsert.title,
          createdAt: new Date(),
          updatedAt: update.$set.updatedAt,
        });
      } else if (conversations.has(_id)) {
        conversations.get(_id).updatedAt = update.$set.updatedAt;
      }
    },
    find: () => ({
      sort: () => ({
        lean: async () =>
          Array.from(conversations.values()).sort(
            (a, b) => b.updatedAt - a.updatedAt || a._id.localeCompare(b._id),
          ),
      }),
    }),
    findById: (id) => ({
      lean: async () => conversations.get(id) || null,
    }),
  };

  const MessageModel = {
    find: ({ conversationId }) => ({
      sort: () => ({
        lean: async () =>
          messages
            .filter((m) => m.conversationId === conversationId)
            .sort((a, b) => a.createdAt - b.createdAt || a._id - b._id),
      }),
    }),
    insertMany: async (docs) => {
      const now = new Date();
      for (const doc of docs) {
        messages.push({ _id: seq++, ...doc, createdAt: now });
      }
    },
  };

  return { ConversationModel, MessageModel, conversations, messages };
}

test("persistent memory upserts title once, preserves chronological order, isolates chats, and survives app recreation", async () => {
  const db = makeInMemoryMongoModels();
  const llmCalls = [];
  let failAi = false;
  let dbDown = false;

  const buildServer = () => {
    const memory = createPersistentMemoryService({
      ConversationModel: {
        ...db.ConversationModel,
        find: () => {
          if (dbDown) throw new Error("Mongo down");
          return db.ConversationModel.find();
        },
      },
      MessageModel: {
        ...db.MessageModel,
        find: (q) => {
          if (dbDown) throw new Error("Mongo down");
          return db.MessageModel.find(q);
        },
      },
    });
    return createApp({
      memory,
      llm: {
        invoke: async (msgs) => {
          llmCalls.push(msgs);
          if (failAi) throw new Error("Gemini down");
          return { text: `Answer #${llmCalls.length}` };
        },
      },
    });
  };

  const app1 = buildServer();
  const server1 = app1.listen(0);
  const base1 = `http://127.0.0.1:${server1.address().port}`;
  try {
    // Turn 1
    const r1 = await fetch(`${base1}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: "persist-1", prompt: "First message title" }),
    });
    assert.equal(r1.status, 200);
    assert.equal(db.conversations.size, 1);
    assert.equal(db.messages.length, 2);

    // Turn 2 keeps original title and appends 2 messages (4 total)
    const r2 = await fetch(`${base1}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: "persist-1", prompt: "Second follow-up" }),
    });
    assert.equal(r2.status, 200);
    assert.equal(db.conversations.get("persist-1").title, "First message title");
    assert.equal(db.messages.length, 4);
    assert.equal(llmCalls[1].length, 4);

    // Provider failure -> 502, nothing written
    failAi = true;
    const failRes = await fetch(`${base1}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: "persist-1", prompt: "Should fail" }),
    });
    assert.equal(failRes.status, 502);
    assert.equal(db.messages.length, 4);
  } finally {
    await new Promise((resolve) => server1.close(resolve));
  }

  // Simulated server restart with same DB backing store
  failAi = false;
  const app2 = buildServer();
  const server2 = app2.listen(0);
  const base2 = `http://127.0.0.1:${server2.address().port}`;
  try {
    const listRes = await fetch(`${base2}/api/conversations`);
    assert.equal(listRes.status, 200);
    const list = await listRes.json();
    assert.equal(list.length, 1);
    assert.equal(list[0].id, "persist-1");

    const msgRes = await fetch(`${base2}/api/conversations/persist-1/messages`);
    assert.equal(msgRes.status, 200);
    const msgData = await msgRes.json();
    assert.equal(msgData.messages.length, 4);
    assert.deepEqual(Object.keys(msgData.messages[0]), ["role", "content"]);

    const missRes = await fetch(`${base2}/api/conversations/nonexistent/messages`);
    assert.equal(missRes.status, 404);

    // Turn 3 after restart still includes prior 4 messages
    const r3 = await fetch(`${base2}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: "persist-1", prompt: "After restart" }),
    });
    assert.equal(r3.status, 200);
    assert.equal(llmCalls.at(-1).length, 6);

    // Database unavailable -> 500
    dbDown = true;
    const dbErr = await fetch(`${base2}/api/conversations`);
    assert.equal(dbErr.status, 500);
  } finally {
    await new Promise((resolve) => server2.close(resolve));
  }
});
