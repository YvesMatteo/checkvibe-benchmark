import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { suggestCards } from "../lib/ai.js";

export default function Decks() {
  const [decks, setDecks] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [notes, setNotes] = useState("");
  const [suggested, setSuggested] = useState([]);

  useEffect(() => {
    api("/api/decks").then((r) => setDecks(r.data?.decks ?? []));
    api("/api/attempts").then((r) => setAttempts(r.data?.attempts ?? []));
  }, []);

  return (
    <main>
      <h1>Your decks</h1>
      <ul>{decks.map((d) => <li key={d.id}><Link to={`/decks/${d.id}`}>{d.title}</Link></li>)}</ul>
      <h2>Recent quizzes</h2>
      <ul>{attempts.map((a) => <li key={a.id}><Link to={`/results/${a.id}`}>Quiz {a.id}: {a.score}%</Link></li>)}</ul>
      <h2>Make cards from notes</h2>
      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
      <button onClick={async () => setSuggested(await suggestCards(notes))}>Suggest cards</button>
      <ul>{suggested.map((c, i) => <li key={i}>{c.front} / {c.back}</li>)}</ul>
      <Link to="/settings">Settings</Link> <Link to="/upgrade">Go premium</Link>
    </main>
  );
}
