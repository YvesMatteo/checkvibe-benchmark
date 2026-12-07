import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api.js";

export default function Result() {
  const { id } = useParams();
  const [attempt, setAttempt] = useState(null);
  useEffect(() => { api(`/api/attempts/${id}`).then((r) => setAttempt(r.data?.attempt ?? null)); }, [id]);
  if (!attempt) return null;
  return (
    <main>
      <h1>{attempt.deck_title}: {attempt.score}%</h1>
      <ol>{attempt.answers.map((a, i) => <li key={i}>{a.correct ? "✓" : "✗"} {a.front}</li>)}</ol>
    </main>
  );
}
