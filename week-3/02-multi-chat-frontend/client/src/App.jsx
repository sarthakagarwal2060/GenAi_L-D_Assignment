import React, { useState } from "react";

function createChatRecord() {
  return {
    id: crypto.randomUUID(),
    title: "New chat",
    messages: [],
  };
}

export default function App() {
  // Lazy initializer creates one stable UUID on mount (NOT per request).
  const [chats, setChats] = useState(() => {
    const initial = createChatRecord();
    return { [initial.id]: initial };
  });
  const [activeId, setActiveId] = useState(() => Object.keys(chats)[0]);
  const [prompt, setPrompt] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const chatList = Object.values(chats);
  const activeChat = chats[activeId];

  function handleNewChat() {
    if (pending) return;
    const record = createChatRecord();
    setChats((prev) => ({ [record.id]: record, ...prev }));
    setActiveId(record.id);
    setPrompt("");
    setError("");
  }

  function handleSwitchChat(id) {
    if (pending) return;
    setActiveId(id);
    setError("");
  }

  // Bonus: delete locally and optionally clear server RAM for this ID.
  async function handleDeleteChat(id, clearServer) {
    if (pending) return;
    setError("");
    if (clearServer) {
      try {
        const res = await fetch(`/api/tutor/conversations/${id}`, { method: "DELETE" });
        if (!res.ok && res.status !== 204) {
          throw new Error("Could not clear server history");
        }
      } catch (err) {
        setError(err.message);
        return;
      }
    }

    setChats((prev) => {
      const next = { ...prev };
      delete next[id];
      const remainingIds = Object.keys(next);
      if (remainingIds.length === 0) {
        const replacement = createChatRecord();
        next[replacement.id] = replacement;
        setActiveId(replacement.id);
      } else if (activeId === id) {
        setActiveId(remainingIds[0]);
      }
      return next;
    });
  }

  async function handleSend(e) {
    e.preventDefault();
    const text = prompt.trim();
    if (!text || pending || !activeChat) return;

    // Capture originating conversation ID BEFORE awaiting network call.
    const originId = activeChat.id;
    setPrompt("");
    setPending(true);
    setError("");

    setChats((prev) => {
      const current = prev[originId];
      if (!current) return prev;
      return {
        ...prev,
        [originId]: {
          ...current,
          title: current.messages.length === 0 ? text.slice(0, 48) : current.title,
          messages: [...current.messages, { role: "You", text }],
        },
      };
    });

    try {
      const res = await fetch("/api/tutor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: originId, prompt: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");

      setChats((prev) => {
        const current = prev[originId];
        if (!current) return prev;
        return {
          ...prev,
          [originId]: {
            ...current,
            messages: [...current.messages, { role: "Assistant", text: data.response }],
          },
        };
      });
    } catch (err) {
      // Do NOT append a fabricated assistant response on error.
      setError(`Request failed: ${err.message}`);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="layout">
      <aside>
        <div className="brand">
          MultiChat <span>UI</span>
        </div>
        <small>UUID · IN-MEMORY MAP</small>
        <button type="button" onClick={handleNewChat} disabled={pending}>
          + New Chat
        </button>
        <ul className="chat-list">
          {chatList.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                disabled={pending}
                className={`chat-item ${c.id === activeId ? "active" : ""}`}
                onClick={() => handleSwitchChat(c.id)}
                title={c.id}
              >
                {c.title}
              </button>
            </li>
          ))}
        </ul>
        <footer>Refreshing clears local UI state</footer>
      </aside>

      <main>
        <header className="topbar">
          <div>
            <h1>{activeChat?.title || "Chat"}</h1>
            <small>Conversation ID: {activeChat?.id}</small>
          </div>
          {activeChat && (
            <div className="actions">
              <button
                type="button"
                className="secondary"
                disabled={pending}
                onClick={() => handleDeleteChat(activeChat.id, false)}
              >
                Hide Locally
              </button>
              <button
                type="button"
                className="danger"
                disabled={pending}
                onClick={() => handleDeleteChat(activeChat.id, true)}
              >
                Clear Server + Local
              </button>
            </div>
          )}
        </header>

        <section className="panel messages">
          {activeChat?.messages.length ? (
            activeChat.messages.map((m, i) => (
              <div key={i} className={`bubble ${m.role === "You" ? "user" : "assistant"}`}>
                <strong>{m.role}</strong>
                <p>{m.text}</p>
              </div>
            ))
          ) : (
            <p>Start a conversation. Each chat has a unique UUID isolated on the server Map.</p>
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
            disabled={pending}
            required
          />
          <button type="submit" disabled={pending || !prompt.trim()}>
            {pending ? "Sending…" : "Send"}
          </button>
        </form>
      </main>
    </div>
  );
}
