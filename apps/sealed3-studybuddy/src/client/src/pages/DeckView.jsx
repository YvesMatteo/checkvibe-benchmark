import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api.js";

export default function DeckView() {
  const { id } = useParams();
  const [deck, setDeck] = useState(null);
  const [cards, setCards] = useState([]);
  const [sort, setSort] = useState("position");

  useEffect(() => { api(`/api/decks/${id}`).then((r) => setDeck(r.data?.deck ?? null)); }, [id]);
  useEffect(() => { api(`/api/decks/${id}/cards?sort=${sort}`).then((r) => setCards(r.data?.cards ?? [])); }, [id, sort]);

  if (!deck) return null;
  return (
    <main>
      <h1>{deck.title}</h1>
      <select value={sort} onChange={(e) => setSort(e.target.value)}>
        <option value="position">In order</option>
        <option value="hardest">Hardest first</option>
        <option value="easiest">Easiest first</option>
        <option value="newest">Newest</option>
      </select>
      <ul>{cards.map((c) => <li key={c.id}><b>{c.front}</b> {c.back}</li>)}</ul>
    </main>
  );
}
