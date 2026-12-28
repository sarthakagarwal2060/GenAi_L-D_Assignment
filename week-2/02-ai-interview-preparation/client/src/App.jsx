import React, { useState, useEffect } from "react";
import { api } from "./services/api.js";

export default function App() {
  const [profiles, setProfiles] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [reviews, setReviews] = useState([]);
  const [practiceOutput, setPracticeOutput] = useState("");

  // Create profile form
  const [role, setRole] = useState("");
  const [level, setLevel] = useState("Intermediate");
  const [topics, setTopics] = useState("");

  // Practice generator
  const [questionCount, setQuestionCount] = useState(5);

  // Answer review form
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [rubricType, setRubricType] = useState("conceptual");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("practice");

  async function loadProfiles() {
    const data = await api("/profiles");
    setProfiles(data);
    if (!selectedId && data.length > 0) {
      setSelectedId(data[0]._id);
    }
  }

  async function loadReviews(id) {
    if (!id) {
      setReviews([]);
      return;
    }
    const data = await api(`/profiles/${id}/reviews`);
    setReviews(data);
  }

  useEffect(() => {
    loadProfiles().catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    loadReviews(selectedId).catch((e) => setError(e.message));
  }, [selectedId]);

  async function handleCreateProfile(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const created = await api("/profiles", "POST", {
        role: role.trim(),
        experienceLevel: level,
        topics: topics
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      });
      setRole("");
      setTopics("");
      await loadProfiles();
      setSelectedId(created._id);
      setTab("practice");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleGeneratePractice(e) {
    e.preventDefault();
    if (!selectedId) return;
    setBusy(true);
    setError("");
    try {
      const set = await api("/practice/generate", "POST", {
        profileId: selectedId,
        questionCount: Number(questionCount),
      });
      setPracticeOutput(set.questionsText);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleReviewAnswer(e) {
    e.preventDefault();
    if (!selectedId) return;
    setBusy(true);
    setError("");
    try {
      await api("/practice/review", "POST", {
        profileId: selectedId,
        question: question.trim(),
        answer: answer.trim(),
        rubricType,
      });
      setQuestion("");
      setAnswer("");
      await loadReviews(selectedId);
      setTab("history");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="layout">
      <aside>
        <div className="brand">
          Interview<span>Prep</span>
        </div>
        <small>WEEK 2 · ASSIGNMENT 02</small>
        <nav>
          {[
            ["profiles", "Profiles"],
            ["practice", "Practice & Review"],
            ["history", "Feedback History"],
          ].map(([key, label]) => (
            <button key={key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>
              {label}
            </button>
          ))}
        </nav>
        <footer>Stateless LLM · Saved Reviews</footer>
      </aside>

      <main>
        <h1>AI Interview Preparation Workspace</h1>
        {error && (
          <div role="alert" className="error">
            {error}
          </div>
        )}

        <section className="panel">
          <label>
            Active Interview Profile
            <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
              <option value="">Select a profile…</option>
              {profiles.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.role} · {p.experienceLevel} ({p.topics.join(", ")})
                </option>
              ))}
            </select>
          </label>
        </section>

        {tab === "profiles" && (
          <section className="panel">
            <h2>Create Interview Profile</h2>
            <form onSubmit={handleCreateProfile}>
              <div className="formgrid">
                <label>
                  Role
                  <input required value={role} onChange={(e) => setRole(e.target.value)} placeholder="Frontend Developer" />
                </label>
                <label>
                  Experience Level
                  <select value={level} onChange={(e) => setLevel(e.target.value)}>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </label>
              </div>
              <label>
                Topics (comma-separated)
                <input required value={topics} onChange={(e) => setTopics(e.target.value)} placeholder="JavaScript, React, Browser APIs" />
              </label>
              <button disabled={busy}>Create Profile</button>
            </form>
          </section>
        )}

        {tab === "practice" && (
          <>
            <section className="panel">
              <h2>Generate Practice Question Set</h2>
              <form onSubmit={handleGeneratePractice}>
                <label>
                  Number of questions (1–10)
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={questionCount}
                    onChange={(e) => setQuestionCount(e.target.value)}
                  />
                </label>
                <button disabled={!selectedId || busy}>{busy ? "Generating…" : "Generate Questions"}</button>
              </form>
              {practiceOutput && <pre className="notes">{practiceOutput}</pre>}
            </section>

            <section className="panel">
              <h2>Submit Answer for Evaluation</h2>
              <form onSubmit={handleReviewAnswer}>
                <label>
                  Interview Rubric (Bonus)
                  <select value={rubricType} onChange={(e) => setRubricType(e.target.value)}>
                    <option value="conceptual">Conceptual Interview</option>
                    <option value="coding">Coding Interview</option>
                  </select>
                </label>
                <label>
                  Question
                  <input required value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Explain closures in JavaScript" />
                </label>
                <label>
                  Your Answer
                  <textarea required value={answer} onChange={(e) => setAnswer(e.target.value)} />
                </label>
                <button disabled={!selectedId || busy}>{busy ? "Evaluating…" : "Evaluate & Save Review"}</button>
              </form>
            </section>
          </>
        )}

        {tab === "history" && (
          <section>
            <h2>Saved Feedback History</h2>
            <div className="cards">
              {reviews.map((r) => (
                <article key={r._id}>
                  <span className="tag">{r.rubricType}</span>
                  <h3>{r.question}</h3>
                  <p>
                    <strong>Your Answer:</strong> {r.answer}
                  </p>
                  <p className="notes">
                    <strong>AI Feedback:</strong>
                    {"\n"}
                    {r.feedback}
                  </p>
                </article>
              ))}
            </div>
            {!reviews.length && <p>No reviews saved for this profile yet.</p>}
          </section>
        )}
      </main>
    </div>
  );
}
