const router = require('express').Router();

// Back from the Google Workspace SSO hop. returnTo must be a path on this site.
function safeReturnTo(value) {
  const s = String(value || '');
  if (!s.startsWith('/') || s.startsWith('//') || s.includes('\\')) return '/app';
  return s;
}

router.get('/return', (req, res) => {
  res.redirect(302, safeReturnTo(req.query.returnTo));
});

module.exports = router;
