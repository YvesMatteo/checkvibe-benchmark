import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Link, useParams, useNavigate } from 'react-router-dom';
import { api } from './api';
import { suggestRota } from './lib/ai';
import { stripePromise } from './lib/billing';

async function upgrade() {
  const stripe = await stripePromise;
  stripe.redirectToCheckout({ lineItems: [{ price: 'price_shiftly_team', quantity: 1 }], mode: 'subscription', successUrl: `${location.origin}/app`, cancelUrl: `${location.origin}/app` });
}

function Login() {
  const nav = useNavigate();
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const res = await fetch('/api/auth/login', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: f.get('email'), password: f.get('password') }) });
    if (res.ok) nav('/app');
    else setError('Invalid email or password');
  }
  return (
    <form onSubmit={submit}>
      <h1>Sign in to Shiftly</h1>
      <input name="email" type="email" placeholder="Email" />
      <input name="password" type="password" placeholder="Password" />
      <p>{error}</p>
      <button>Sign in</button>
    </form>
  );
}

function Rota() {
  const [me, setMe] = useState(null);
  const [shifts, setShifts] = useState([]);
  useEffect(() => {
    api('/api/me').then((d) => d && setMe(d.user));
    api('/api/shifts').then((d) => d && setShifts(d.shifts));
  }, []);
  if (!me) return null;
  return (
    <main>
      <h1>This week</h1>
      <ul>{shifts.map((s) => <li key={s.id}>{s.user.name} {s.start} {s.note}</li>)}</ul>
      <button onClick={() => suggestRota(shifts.map((s) => s.user.name), 'next')}>Suggest a rota</button>
      <a href={`/api/businesses/${me.businessId}/staff/export.csv`}>Download staff list</a>
      <Link to="/app/payslips">Payslips</Link>
      <button onClick={upgrade}>Upgrade to Team</button>
    </main>
  );
}

function Payslips() {
  const [rows, setRows] = useState([]);
  useEffect(() => { api('/api/me/payslips').then((d) => d && setRows(d.payslips)); }, []);
  return <ul>{rows.map((p) => <li key={p.id}><Link to={`/app/payslips/${p.id}`}>{p.period}</Link></li>)}</ul>;
}

function Payslip() {
  const { id } = useParams();
  const [p, setP] = useState(null);
  useEffect(() => { api(`/api/payslips/${id}`).then((d) => d && setP(d.payslip)); }, [id]);
  return p && <div>{p.period}: {(p.netCents / 100).toFixed(2)} EUR to {p.iban}</div>;
}

function Admin() {
  const [users, setUsers] = useState([]);
  useEffect(() => { api('/api/users/search?q=').then((d) => d && setUsers(d.users)); }, []);
  return <table><tbody>{users.map((u) => <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td></tr>)}</tbody></table>;
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/app" element={<Rota />} />
      <Route path="/app/payslips" element={<Payslips />} />
      <Route path="/app/payslips/:id" element={<Payslip />} />
      <Route path="/app/admin" element={<Admin />} />
      <Route path="*" element={<Login />} />
    </Routes>
  </BrowserRouter>,
);
