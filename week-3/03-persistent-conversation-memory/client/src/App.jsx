import React, { useEffect, useState } from "react";

export default function App() {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(() => crypto.randomUUID());
  const [messages, setMessages] = useState([]);
  const [prompt, setPrompt] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function refreshList() {
    const res = await fetch("/api/conversations");
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not load conversations");
    setConversations(data);
    return data;
  }

  useEffect(() => {
    refreshList()
      .then((list) => {
        if (list.length > 0) {
          return selectConversation(list[0].id);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoadingList(false));
  }, []);

  async function selectConversation(id) {
    if (busy) return;
    setActiveId(id);
    setError("");
    setLoadingMessages(true);
    try {
      const res = await fetch(`/api/conversations/${id}/messages`);
      if (res.status === 404) {
        setMessages([]);
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load messages");
      setMessages(data.messages);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMessages(false);
    }
  }

  function newChat() {
    if (busy) return;
    setActiveId(crypto.randomUUID());
    setMessages([]);
    setPrompt("");
    setError("");
  }

  async function handleSend(e) {
    e.preventDefault();
    const text = prompt.trim();
    if (!text || busy) return;

    const originId = activeId;
    setPrompt("");
    setBusy(true);
    setError("");
    setMessages((prev) => [...prev, { role: "user", content: text }]);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: originId, prompt: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Chat failed");

      setMessages((prev) => [...prev, { role: "assistant", content: data.response }]);
      await refreshList();
    } catch (err) {
      setMessages((prev) => prev.slice(0, -1));
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="layout">
      <aside>
        <div className="brand">
          Persist<span>Chat</span>
        </div>
        <small>MONGODB MEMORY · WEEK 3</small>
        <button type="button" onClick={newChat} disabled={busy}>
          + New Chat
        </button>
        {loadingList ? (
          <small>Loading history…</small>
        ) : (
          <ul className="chat-list">
            {conversations.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  disabled={busy}
                  className={`chat-item ${c.id === activeId ? "active" : ""}`}
                  onClick={() => selectConversation(c.id)}
                  title={c.title}
                >
                  {c.title}
                </button>
              </li>
            ))}
          </ul>
        )}
        <footer>Persisted across refreshes & restarts</footer>
      </aside>

      <main>
        <header>
          <h1>Persistent Conversation History</h1>
          <small>Active ID: {activeId}</small>
        </header>

        <section className="panel messages">
          {loadingMessages ? (
            <p>Loading messages…</p>
          ) : messages.length ? (
            messages.map((m, i) => (
              <div key={i} className={`bubble ${m.role === "user" ? "user" : "assistant"}`}>
                <strong>{m.role === "user" ? "You" : "Assistant"}</strong>
                <p>{m.content}</p>
              </div>
            ))
          ) : (
            <p>Start a conversation. History is saved in MongoDB and reloaded on refresh.</p>
          )}
        </section>

        {error && (
          <div role="alert" className="error">
            {error}
          </div>
        )}

        <form onSubmit={handleSend} className="panel composer">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask a question…"
            disabled={busy}
            required
          />
          <button type="submit" disabled={busy || !prompt.trim()}>
            {busy ? "Sending…" : "Send"}
          </button>
        </form>
      </main>
    </div>
  );
}
