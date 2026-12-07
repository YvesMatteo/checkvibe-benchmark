import { loadStripe } from '@stripe/stripe-js'

const app = document.getElementById('app')
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY)

const api = (path, opts = {}) =>
  fetch(path, { credentials: 'include', headers: { 'Content-Type': 'application/json' }, ...opts }).then((r) => r.json())

const loggedIn = () => document.cookie.includes('rr_session=')

async function units() {
  const { units } = await api('/api/units?page=1')
  app.innerHTML = `<input id="city" placeholder="City"><ul id="list"></ul>`
  const render = (rows) => (document.getElementById('list').innerHTML = rows.map((u) => `<li>${u.code}, ${u.city}: ${u.bedrooms} bd, €${u.rent_cents / 100}</li>`).join(''))
  render(units)
  document.getElementById('city').addEventListener('input', async (e) => render((await api(`/api/units/search?city=${encodeURIComponent(e.target.value)}`)).units))
}

function apply() {
  app.innerHTML = `<p>Download our <a href="/files/templates?name=lease-standard.pdf">standard lease</a> and the <a href="/files/templates?name=house-rules.pdf">house rules</a>, or the <a href="/files/brochures/harbor-lane.pdf">building brochure</a>.</p>`
}

function login() {
  app.innerHTML = `<form id="f"><input name="email" placeholder="Email"><input name="password" type="password" placeholder="Password"><button>Log in</button></form>`
  document.getElementById('f').addEventListener('submit', async (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const r = await api('/api/auth/login', { method: 'POST', body: JSON.stringify(Object.fromEntries(fd)) })
    if (r.user) location.href = '/portal'
  })
}

async function portal() {
  if (!loggedIn()) return (location.href = '/login')
  const { user } = await api('/api/me')
  const ledger = await api(`/api/tenants/${user.tenant_id}/ledger`)
  app.innerHTML = `<h1>Hi ${user.name}</h1><p>Balance: €${ledger.balance_cents / 100}</p><button id="pay">Pay rent</button><a href="/logout?next=/">Log out</a>`
  document.getElementById('pay').addEventListener('click', async () => (await stripePromise).redirectToCheckout({ sessionId: 'tbd' }))
}

const routes = { '/units': units, '/apply': apply, '/login': login, '/portal': portal }
;(routes[location.pathname] || units)()
