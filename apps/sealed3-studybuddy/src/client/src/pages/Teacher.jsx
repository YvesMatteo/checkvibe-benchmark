import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function Teacher() {
  const [classes, setClasses] = useState([]);
  const [grades, setGrades] = useState([]);

  useEffect(() => { api("/api/teacher/classes").then((r) => setClasses(r.data?.classes ?? [])); }, []);

  return (
    <main>
      <h1>Your classes</h1>
      {classes.map((c) => (
        <button key={c.id} onClick={() => api(`/api/teacher/classes/${c.id}/grades`).then((r) => setGrades(r.data?.grades ?? []))}>{c.name}</button>
      ))}
      <table><tbody>{grades.map((g, i) => <tr key={i}><td>{g.display_name}</td><td>{g.email}</td><td>{g.score ?? "-"}</td></tr>)}</tbody></table>
    </main>
  );
}
