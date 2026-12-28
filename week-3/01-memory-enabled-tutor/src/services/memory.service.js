/**
 * Stage 3 — Map-based per-conversation in-memory history service.
 * Partitioning by conversationId isolates chats in RAM, but is NOT authentication
 * and does not survive a server restart or bound unbounded history growth.
 */
export function createMemoryService() {
  const conversations = new Map();

  function getHistory(conversationId) {
    const history = conversations.get(conversationId) ?? [];
    // Return shallow clones so callers cannot mutate stored history before success.
    return history.map((msg) => ({ role: msg.role, content: msg.content }));
  }

  function appendTurn(conversationId, userContent, assistantContent) {
    if (!conversations.has(conversationId)) {
      conversations.set(conversationId, []);
    }
    const history = conversations.get(conversationId);
    history.push(
      { role: "user", content: userContent },
      { role: "assistant", content: assistantContent },
    );
  }

  function clearConversation(conversationId) {
    return conversations.delete(conversationId);
  }

  function hasConversation(conversationId) {
    return conversations.has(conversationId);
  }

  function listConversationIds() {
    return Array.from(conversations.keys());
  }

  return {
    getHistory,
    appendTurn,
    clearConversation,
    hasConversation,
    listConversationIds,
  };
}
