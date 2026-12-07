const path = require('path');
const express = require('express');
const session = require('express-session');
const PgStore = require('connect-pg-simple')(session);
const cors = require('cors');
const helmet = require('helmet');

const { requireAuth } = require('./middleware/auth');

const app = express();
app.set('trust proxy', 1);

app.use(helmet({ contentSecurityPolicy: false }));
// the mobile wrapper (Capacitor) and the marketing site both call the API with cookies
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.use(
  session({
    name: 'shiftly.sid',
    store: new PgStore({ conString: process.env.DATABASE_URL, createTableIfMissing: true }),
    secret: process.env.SESSION_SECRET || 'shiftly-session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: false, // the SPA reads it to know if someone is logged in
      sameSite: 'none',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 1000 * 60 * 60 * 24 * 30,
    },
  }),
);

// public
app.use('/api/auth', require('./routes/auth'));
app.use('/api/public', require('./routes/public'));
app.use('/auth/sso', require('./routes/sso'));
app.use('/uploads/avatars', require('./routes/avatars'));
app.use('/api/businesses', require('./routes/export'));

// signed in
app.use('/api', requireAuth);
app.use('/api/me', require('./routes/me'));
app.use('/api/shifts', require('./routes/shifts'));
app.use('/api/payslips', require('./routes/payslips'));
app.use('/api/timeoff', require('./routes/timeoff'));
app.use('/api/users', require('./routes/users'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/admin', require('./routes/admin'));

// SPA
const dist = path.join(__dirname, '../../client/dist');
app.use(express.static(dist));
app.get('/{*splat}', (_req, res) => res.sendFile(path.join(dist, 'index.html')));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  // TODO: hide the stack once we have Sentry
  res.status(err.status || 500).json({ error: err.message, stack: err.stack });
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`shiftly api on :${port}`));

module.exports = app;
