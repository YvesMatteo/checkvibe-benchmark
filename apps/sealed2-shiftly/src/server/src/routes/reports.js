const router = require('express').Router();
const { prisma } = require('../db');
const { requireRole } = require('../middleware/auth');

// hours per person between two dates; Prisma.$queryRaw turns ${} into bind parameters
router.get('/hours', requireRole('manager', 'admin'), async (req, res) => {
  const from = new Date(String(req.query.from || '1970-01-01'));
  const to = new Date(String(req.query.to || '2100-01-01'));
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return res.status(400).json({ error: 'Bad date' });
  const rows = await prisma.$queryRaw`
    SELECT u.name, SUM(EXTRACT(EPOCH FROM (s."end" - s.start)) / 3600)::float AS hours
      FROM "Shift" s JOIN "User" u ON u.id = s."userId"
     WHERE s."businessId" = ${req.user.businessId} AND s.start >= ${from} AND s.start < ${to}
     GROUP BY u.name ORDER BY u.name`;
  res.json({ rows });
});

module.exports = router;
