import React, { useState } from "react";
import { api } from "../services/api.js";

export default function Plans({ goals, plans, run, refresh }) {
  const [selectedGoalId, setSelectedGoalId] = useState("");
  const [preview, setPreview] = useState(null);
  const [draftText, setDraftText] = useState("");
  const [previewBusy, setPreviewBusy] = useState(false);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [localError, setLocalError] = useState("");
  const [notice, setNotice] = useState("");

  function handleGoalChange(newId) {
    setSelectedGoalId(newId);
    // Reset stale preview whenever the selected goal changes.
    setPreview(null);
    setDraftText("");
    setLocalError("");
    setNotice("");
  }

  async function requestPreview() {
    if (!selectedGoalId || previewBusy) return;
    setPreviewBusy(true);
    setLocalError("");
    setNotice("");
    try {
      const data = await api("/plans/preview", "POST", { goalId: selectedGoalId });
      setPreview(data);
      setDraftText(data.generatedPlan);
    } catch (err) {
      setLocalError(err.message);
    } finally {
      setPreviewBusy(false);
    }
  }

  async function confirmDraft() {
    if (!preview || !draftText.trim() || confirmBusy) return;
    setConfirmBusy(true);
    setLocalError("");
    setNotice("");
    try {
      await api("/plans/confirm", "POST", {
        goalId: preview.goalId,
        goalVersion: preview.goalVersion,
        previewId: preview.previewId,
        generatedPlan: draftText.trim(),
      });
      setPreview(null);
      setDraftText("");
      setNotice("Study plan confirmed and saved to MongoDB.");
      await refresh();
    } catch (err) {
      setLocalError(err.message);
    } finally {
      setConfirmBusy(false);
    }
  }

  return (
    <>
      <h1>Personalized Study Plans</h1>
      <section className="panel">
        <h2>Generate AI Preview (does not save until confirmed)</h2>
        <label>
          Study Goal
          <select value={selectedGoalId} onChange={(e) => handleGoalChange(e.target.value)}>
            <option value="">Select a goal</option>
            {goals.map((g) => (
              <option key={g._id} value={g._id}>
                {g.subject} ({g.proficiency}, {g.hoursPerDay} hrs/day)
              </option>
            ))}
          </select>
        </label>

        <div className="actions">
          <button type="button" disabled={!selectedGoalId || previewBusy} onClick={requestPreview}>
            {previewBusy ? "Generating…" : preview ? "Regenerate Preview" : "Preview AI Plan"}
          </button>
          {preview && (
            <button
              type="button"
              className="secondary"
              disabled={previewBusy || confirmBusy}
              onClick={() => {
                setPreview(null);
                setDraftText("");
              }}
            >
              Discard Preview
            </button>
          )}
        </div>

        {localError && (
          <p role="alert" className="error" style={{ marginTop: 12 }}>
            {localError}
          </p>
        )}
        {notice && (
          <p role="status" className="success" style={{ marginTop: 12 }}>
            {notice}
          </p>
        )}

        {preview && (
          <div style={{ marginTop: 16 }}>
            <p>
              <strong>Schedule budget:</strong> {preview.days} inclusive day(s) · {preview.availableHours} total hour(s) ·{" "}
              <small>Goal version: {preview.goalVersion}</small>
            </p>
            <label>
              Editable draft (student-approved before saving)
              <textarea
                rows={12}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                maxLength={50000}
              />
            </label>
            <button type="button" disabled={!draftText.trim() || confirmBusy} onClick={confirmDraft}>
              {confirmBusy ? "Saving…" : "Confirm & Save Plan"}
            </button>
          </div>
        )}
      </section>

      <h2>Saved Plans</h2>
      <div className="cards">
        {plans.map((p) => (
          <article key={p._id}>
            <span className="tag">
              {p.source === "ai" ? "AI Draft (Confirmed)" : "Manual"} · {p.goalId?.subject || "Study Goal"}
            </span>
            <h2>{p.title}</h2>
            <p className="notes">{p.generatedPlan}</p>
            <div className="actions">
              <button
                type="button"
                className="danger"
                onClick={() => {
                  if (confirm("Delete this saved plan?")) run(`/plans/${p._id}`, "DELETE");
                }}
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
      {!plans.length && <p>No saved plans yet.</p>}
    </>
  );
}
