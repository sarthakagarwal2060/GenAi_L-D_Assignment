export function createMemoryService() {
  const conversations = new Map();

  return {
    getHistory(conversationId) {
      const history = conversations.get(conversationId) ?? [];
      return history.map((m) => ({ role: m.role, content: m.content }));
    },
    appendTurn(conversationId, userContent, assistantContent) {
      if (!conversations.has(conversationId)) conversations.set(conversationId, []);
      conversations.get(conversationId).push(
        { role: "user", content: userContent },
        { role: "assistant", content: assistantContent },
      );
    },
    clearConversation(conversationId) {
      return conversations.delete(conversationId);
    },
  };
}
