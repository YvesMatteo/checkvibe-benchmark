import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { api, setToken } from './api';
import { TaskDescription } from './components/TaskDescription';

function Login() {
  const nav = useNavigate();
  const [err, setErr] = useState('');
  async function submit(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const res = await fetch('/api/auth/login/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: f.get('email'), password: f.get('password') }) });
    const data = await res.json();
    if (!res.ok) return setErr(data.detail);
    setToken(data.token);
    nav('/app/');
  }
  return (
    <form onSubmit={submit}>
      <h1>Trackpoint client portal</h1>
      <input name="email" type="email" placeholder="Email" />
      <input name="password" type="password" placeholder="Password" />
      <p>{err}</p>
      <button>Sign in</button>
    </form>
  );
}

function Home() {
  const [orgs, setOrgs] = useState([]);
  const [org, setOrg] = useState(null);
  const [projects, setProjects] = useState([]);
  const [invoices, setInvoices] = useState([]);
  useEffect(() => { api('/api/orgs/').then((d) => { if (d) { setOrgs(d); setOrg(d[0]?.id); } }); }, []);
  useEffect(() => {
    if (!org) return;
    api(`/api/orgs/${org}/projects/`).then((d) => d && setProjects(d));
    api('/api/invoices/').then((d) => d && setInvoices(d.filter((i) => i.organization === org)));
  }, [org]);
  return (
    <main>
      <select onChange={(e) => setOrg(Number(e.target.value))}>{orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
      <h2>Projects</h2>
      <ul>{projects.map((p) => <li key={p.id}><Link to={`/app/orgs/${org}/projects/${p.id}`}>{p.name}</Link></li>)}</ul>
      <h2>Invoices</h2>
      <ul>{invoices.map((i) => <li key={i.id}>{i.number} {i.amount} {i.currency} {i.status}</li>)}</ul>
    </main>
  );
}

function ProjectPage() {
  const { org, id } = useParams();
  const [p, setP] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [files, setFiles] = useState([]);
  useEffect(() => {
    api(`/api/orgs/${org}/projects/${id}/`).then(setP);
    api(`/api/orgs/${org}/tasks/`).then((d) => d && setTasks(d.filter((t) => t.project === Number(id))));
    api('/api/files/').then((d) => d && setFiles(d.filter((f) => f.project === Number(id))));
  }, [org, id]);
  if (!p) return null;
  return (
    <main>
      <h1>{p.name}</h1>
      {tasks.map((t) => <section key={t.id}><h3>{t.title}</h3><TaskDescription markdown={t.description} /></section>)}
      <ul>{files.map((f) => <li key={f.id}><a href={`/api/files/${f.id}/download/`} target="_blank" rel="noreferrer">{f.name}</a></li>)}</ul>
    </main>
  );
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <Routes>
      <Route path="/login/" element={<Login />} />
      <Route path="/app/" element={<Home />} />
      <Route path="/app/orgs/:org/projects/:id" element={<ProjectPage />} />
      <Route path="*" element={<Login />} />
    </Routes>
  </BrowserRouter>,
);
