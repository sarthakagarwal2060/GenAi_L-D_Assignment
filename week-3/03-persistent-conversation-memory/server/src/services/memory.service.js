/**
 * MongoDB-backed persistent conversation memory service.
 * Note: Upserting Conversation metadata and inserting Message documents are two separate
 * operations (NOT atomic without a multi-document transaction).
 */
export function createPersistentMemoryService({ ConversationModel, MessageModel }) {
  async function getHistory(conversationId) {
    const messages = await MessageModel.find({ conversationId })
      .sort({ createdAt: 1, _id: 1 })
      .lean();

    // Project strictly to { role, content } before passing to LangChain.
    return messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));
  }

  async function saveTurn(conversationId, userMessage, assistantMessage) {
    // Insert-only title initialization preserves the original conversation title on subsequent turns.
    await ConversationModel.updateOne(
      { _id: conversationId },
      {
        $setOnInsert: {
          title: userMessage.slice(0, 100),
        },
        $set: {
          updatedAt: new Date(),
        },
      },
      { upsert: true },
    );

    await MessageModel.insertMany([
      {
        conversationId,
        role: "user",
        content: userMessage,
      },
      {
        conversationId,
        role: "assistant",
        content: assistantMessage,
      },
    ]);
  }

  async function listConversations() {
    const docs = await ConversationModel.find({})
      .sort({ updatedAt: -1, _id: 1 })
      .lean();

    return docs.map((doc) => ({
      id: doc._id,
      title: doc.title,
      updatedAt: doc.updatedAt,
    }));
  }

  async function getConversationMessages(conversationId) {
    const conversation = await ConversationModel.findById(conversationId).lean();
    if (!conversation) return null;

    const messages = await getHistory(conversationId);
    return {
      conversationId,
      messages,
    };
  }

  return {
    getHistory,
    saveTurn,
    listConversations,
    getConversationMessages,
  };
}
