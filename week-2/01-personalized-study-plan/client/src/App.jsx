import React, { useState, useEffect } from "react";
import { api } from "./services/api.js";
import Goals from "./pages/Goals.jsx";
import Plans from "./pages/Plans.jsx";

export default function App() {
  const [page, setPage] = useState("Plans");
  const [goals, setGoals] = useState([]);
  const [plans, setPlans] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const [g, p] = await Promise.all([api("/goals"), api("/plans")]);
    setGoals(g);
    setPlans(p);
  }

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);

  async function run(path, method, body) {
    if (busy) return false;
    setBusy(true);
    setError("");
    try {
      await api(path, method, body);
      await load();
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="layout">
      <aside>
        <div className="brand">
          StudyPilot <span>AI</span>
        </div>
        <small>WEEK 2 · ASSIGNMENT 01</small>
        <nav>
          {["Goals", "Plans"].map((p) => (
            <button key={p} className={page === p ? "active" : ""} onClick={() => setPage(p)}>
              {p}
            </button>
          ))}
        </nav>
        <footer>Preview & Confirm Study Plans</footer>
      </aside>
      <main>
        {error && (
          <div role="alert" className="error">
            {error}{" "}
            <button
              className="secondary"
              onClick={() => {
                setError("");
                load().catch((e) => setError(e.message));
              }}
            >
              Retry
            </button>
          </div>
        )}
        {page === "Goals" && <Goals goals={goals} run={run} />}
        {page === "Plans" && <Plans goals={goals} plans={plans} run={run} refresh={load} />}
      </main>
    </div>
  );
}
