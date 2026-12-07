import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

export default function Home() {
  const [q, setQ] = useState("");
  const [decks, setDecks] = useState([]);
  const [stats, setStats] = useState(null);

  useEffect(() => { api("/api/public/stats").then((r) => setStats(r.data)); }, []);
  useEffect(() => {
    const t = setTimeout(() => api(`/api/decks/search?q=${encodeURIComponent(q)}`).then((r) => setDecks(r.data?.decks ?? [])), 250);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <main>
      <h1>Learn faster with flashcards</h1>
      {stats && <p>{stats.publicDecks} public decks, {stats.cards} cards</p>}
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the library" />
      <ul>{decks.map((d) => <li key={d.id}><Link to={`/decks/${d.id}`}>{d.title}</Link> <small>{d.subject}</small></li>)}</ul>
      <p>Featured: <a href="/api/notes/download?file=3f9c2e1b7d045681a2c4e6f8b0d1e3a5">Ms Okafor&apos;s biology notes, week 3</a></p>
      <Link to="/login">Log in</Link>
    </main>
  );
}
