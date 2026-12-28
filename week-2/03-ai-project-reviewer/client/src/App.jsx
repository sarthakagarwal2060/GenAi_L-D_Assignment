import React, { useState, useEffect } from "react";
import { api } from "./services/api.js";

export default function App() {
  const [rubrics, setRubrics] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [selectedSubId, setSelectedSubId] = useState("");
  const [reviews, setReviews] = useState([]);
  const [edits, setEdits] = useState({});

  // Rubric form
  const [rubricTitle, setRubricTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [criteriaText, setCriteriaText] = useState("Functionality: Required endpoints work\nValidation: Rejects invalid input with 400");

  // Submission form
  const [subRubricId, setSubRubricId] = useState("");
  const [projectName, setProjectName] = useState("");
  const [summary, setSummary] = useState("");
  const [codeExcerpt, setCodeExcerpt] = useState("");

  const [tab, setTab] = useState("dashboard");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function loadAll() {
    const [r, s] = await Promise.all([api("/rubrics"), api("/submissions")]);
    setRubrics(r);
    setSubmissions(s);
    if (!subRubricId && r.length) setSubRubricId(r[0]._id);
    if (!selectedSubId && s.length) setSelectedSubId(s[0]._id);
  }

  async function loadReviews(subId) {
    if (!subId) {
      setReviews([]);
      return;
    }
    const list = await api(`/submissions/${subId}/reviews`);
    setReviews(list);
    const nextEdits = {};
    for (const rev of list) {
      nextEdits[rev._id] = rev.finalFeedback ?? rev.draftFeedback;
    }
    setEdits(nextEdits);
  }

  useEffect(() => {
    loadAll().catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    loadReviews(selectedSubId).catch((e) => setError(e.message));
  }, [selectedSubId]);

  async function handleCreateRubric(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const criteria = criteriaText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [name, ...rest] = line.split(":");
          return { name: name.trim(), description: rest.join(":").trim() || name.trim() };
        });
      const created = await api("/rubrics", "POST", {
        title: rubricTitle.trim(),
        assignmentInstructions: instructions.trim(),
        criteria,
      });
      setRubricTitle("");
      setInstructions("");
      await loadAll();
      setSubRubricId(created._id);
      setTab("submit");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateSubmission(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const created = await api("/submissions", "POST", {
        rubricId: subRubricId,
        projectName: projectName.trim(),
        summary: summary.trim(),
        codeExcerpt: codeExcerpt.trim(),
      });
      setProjectName("");
      setSummary("");
      setCodeExcerpt("");
      await loadAll();
      setSelectedSubId(created._id);
      setTab("dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerateDraft() {
    if (!selectedSubId) return;
    setBusy(true);
    setError("");
    try {
      await api(`/submissions/${selectedSubId}/reviews`, "POST");
      await loadReviews(selectedSubId);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleApprove(reviewId) {
    const finalFeedback = (edits[reviewId] || "").trim();
    if (!finalFeedback) return;
    setBusy(true);
    setError("");
    try {
      await api(`/reviews/${reviewId}/approve`, "PATCH", { finalFeedback });
      await Promise.all([loadAll(), loadReviews(selectedSubId)]);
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
          Review<span>Desk</span>
        </div>
        <small>WEEK 2 · ASSIGNMENT 03</small>
        <nav>
          {[
            ["dashboard", "Review Dashboard"],
            ["rubrics", "Rubrics"],
            ["submit", "Submissions"],
          ].map(([key, label]) => (
            <button key={key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>
              {label}
            </button>
          ))}
        </nav>
        <footer>Human-in-the-Loop Approval</footer>
      </aside>

      <main>
        <h1>AI Project Submission Review Dashboard</h1>
        {error && (
          <div role="alert" className="error">
            {error}
          </div>
        )}

        {tab === "rubrics" && (
          <section className="panel">
            <h2>Create Grading Rubric</h2>
            <form onSubmit={handleCreateRubric}>
              <label>
                Title
                <input required value={rubricTitle} onChange={(e) => setRubricTitle(e.target.value)} />
              </label>
              <label>
                Assignment Instructions
                <textarea required value={instructions} onChange={(e) => setInstructions(e.target.value)} />
              </label>
              <label>
                Criteria (one per line: Name: Description)
                <textarea required value={criteriaText} onChange={(e) => setCriteriaText(e.target.value)} />
              </label>
              <button disabled={busy}>Save Rubric</button>
            </form>
          </section>
        )}

        {tab === "submit" && (
          <section className="panel">
            <h2>Add Synthetic Student Submission</h2>
            <form onSubmit={handleCreateSubmission}>
              <label>
                Rubric
                <select required value={subRubricId} onChange={(e) => setSubRubricId(e.target.value)}>
                  <option value="">Select rubric…</option>
                  {rubrics.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Project Name
                <input required value={projectName} onChange={(e) => setProjectName(e.target.value)} />
              </label>
              <label>
                Submission Summary
                <textarea required value={summary} onChange={(e) => setSummary(e.target.value)} />
              </label>
              <label>
                Selected Code Excerpt (optional)
                <textarea value={codeExcerpt} onChange={(e) => setCodeExcerpt(e.target.value)} />
              </label>
              <button disabled={busy}>Save Submission</button>
            </form>
          </section>
        )}

        {tab === "dashboard" && (
          <>
            <section className="panel">
              <label>
                Select Submission
                <select value={selectedSubId} onChange={(e) => setSelectedSubId(e.target.value)}>
                  <option value="">Select a submission…</option>
                  {submissions.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.projectName} [{s.status}]
                    </option>
                  ))}
                </select>
              </label>
              <button disabled={!selectedSubId || busy} onClick={handleGenerateDraft}>
                {busy ? "Working…" : "Generate AI Draft Review"}
              </button>
            </section>

            {reviews.map((rev) => (
              <article key={rev._id}>
                <span className={`tag ${rev.status === "approved" ? "approved" : ""}`}>
                  {rev.status.toUpperCase()}
                </span>
                <h3>AI Draft Feedback</h3>
                <pre className="notes">{rev.draftFeedback}</pre>

                {rev.status === "draft" ? (
                  <>
                    <label>
                      Edit Instructor Final Feedback before Approval
                      <textarea
                        rows={8}
                        value={edits[rev._id] || ""}
                        onChange={(e) => setEdits((prev) => ({ ...prev, [rev._id]: e.target.value }))}
                      />
                    </label>
                    <button disabled={busy || !(edits[rev._id] || "").trim()} onClick={() => handleApprove(rev._id)}>
                      Approve & Release Feedback
                    </button>
                  </>
                ) : (
                  <>
                    <h3>Instructor-Approved Final Feedback</h3>
                    <pre className="notes approved-box">{rev.finalFeedback}</pre>
                    <small>Approved at: {rev.approvedAt ? new Date(rev.approvedAt).toLocaleString() : "—"}</small>
                  </>
                )}
              </article>
            ))}
            {selectedSubId && !reviews.length && <p>No reviews yet for this submission.</p>}
          </>
        )}
      </main>
    </div>
  );
}
