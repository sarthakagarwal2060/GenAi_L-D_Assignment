import React, { useState } from "react";

export default function Goals({ goals, run }) {
  const [subject, setSubject] = useState("");
  const [topics, setTopics] = useState("");
  const [deadline, setDeadline] = useState("");
  const [hoursPerDay, setHoursPerDay] = useState("1.5");
  const [proficiency, setProficiency] = useState("Beginner");

  async function submit(e) {
    e.preventDefault();
    const ok = await run("/goals", "POST", {
      subject: subject.trim(),
      topics: topics
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      deadline,
      hoursPerDay: Number(hoursPerDay),
      proficiency,
    });
    if (ok) {
      setSubject("");
      setTopics("");
      setDeadline("");
    }
  }

  return (
    <>
      <h1>Study Goals</h1>
      <section className="panel">
        <h2>Create a study goal</h2>
        <form onSubmit={submit}>
          <div className="formgrid">
            <label>
              Subject
              <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="React" />
            </label>
            <label>
              Deadline (UTC date)
              <input required type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </label>
            <label>
              Hours per day
              <input
                required
                type="number"
                min="0.5"
                max="24"
                step="0.5"
                value={hoursPerDay}
                onChange={(e) => setHoursPerDay(e.target.value)}
              />
            </label>
            <label>
              Proficiency
              <select value={proficiency} onChange={(e) => setProficiency(e.target.value)}>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </label>
          </div>
          <label>
            Topics (comma-separated)
            <input
              required
              value={topics}
              onChange={(e) => setTopics(e.target.value)}
              placeholder="Hooks, Routing, Redux"
            />
          </label>
          <button>Save Goal</button>
        </form>
      </section>

      <div className="cards">
        {goals.map((g) => (
          <article key={g._id}>
            <span className="tag">{g.proficiency}</span>
            <h2>{g.subject}</h2>
            <p>{g.topics.join(", ")}</p>
            <small>
              Deadline: {new Date(g.deadline).toISOString().split("T")[0]} · {g.hoursPerDay} hrs/day
            </small>
            <div className="actions">
              <button
                type="button"
                className="danger"
                onClick={() => {
                  if (confirm("Delete this goal?")) run(`/goals/${g._id}`, "DELETE");
                }}
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
      {!goals.length && <p>No study goals yet. Add one above or run npm run seed in server/.</p>}
    </>
  );
}
