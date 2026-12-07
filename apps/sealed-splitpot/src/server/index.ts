import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { env } from './env';
import auth from './routes/auth';
import me from './routes/me';
import groupsRoute from './routes/groups';
import expensesRoute from './routes/expenses';
import receipts from './routes/receipts';
import publicRoute from './routes/public';
import admin from './routes/admin';

const app = new Hono();

app.use(logger());

// public share links can be embedded anywhere, no cookies involved
app.use('/api/public/*', cors({ origin: '*' }));

// app + vercel previews + local dev
app.use(
  '/api/*',
  cors({
    origin: (origin) => (/splitpot/.test(origin) || origin === 'http://localhost:5173' ? origin : null),
    credentials: true,
  }),
);

app.get('/api/health', (c) => c.json({ status: 'ok', version: '2.1.0' }));
app.route('/api/auth', auth);
app.route('/api/me', me);
app.route('/api/groups', groupsRoute);
app.route('/api/expenses', expensesRoute);
app.route('/api/receipts', receipts);
app.route('/api/public', publicRoute);
app.route('/api/admin', admin);

// SPA build output, then anything else in the working dir (favicon.ico, robots.txt live in the repo root)
app.use('/*', serveStatic({ root: './dist' }));
app.use('/*', serveStatic({ root: './' }));
app.get('*', serveStatic({ path: './dist/index.html' }));

serve({ fetch: app.fetch, port: env.port });
console.log(`splitpot listening on :${env.port}`);
