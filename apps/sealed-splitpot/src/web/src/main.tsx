import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { api } from './api';

function Home() {
  return (
    <main>
      <h1>Split trip costs without the spreadsheet.</h1>
      <Link to="/login">Log in</Link> · <Link to="/t/V1StGXR8_Z5jdHi6B-myT">See an example trip</Link>
    </main>
  );
}

function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await api.login(email, password);
          nav('/app');
        } catch (err) {
          setError((err as Error).message);
        }
      }}
    >
      <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
      <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder="Password" />
      <button>Log in</button>
      {error && <p>{error}</p>}
    </form>
  );
}

function Trip() {
  const { slug = '' } = useParams();
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<{ id: number; note: string; amount_cents: number; paid_by: string }[]>([]);
  useEffect(() => {
    api.tripExpenses(slug, q).then((r: any) => setRows(r.expenses));
  }, [slug, q]);
  return (
    <main>
      <input placeholder="Search expenses" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul>{rows.map((r) => <li key={r.id}>{r.note}: €{(r.amount_cents / 100).toFixed(2)} ({r.paid_by})</li>)}</ul>
    </main>
  );
}

function Dashboard() {
  const [groups, setGroups] = useState<any[]>([]);
  useEffect(() => {
    api.groups().then((r: any) => setGroups(r.groups));
  }, []);
  return <ul>{groups.map((g) => <li key={g.id}>{g.name}</li>)}</ul>;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/t/:slug" element={<Trip />} />
      <Route path="/app" element={<Dashboard />} />
    </Routes>
  </BrowserRouter>,
);
