const router = require('express').Router();
const { prisma } = require('../db');
const { requireRole } = require('../middleware/auth');

router.use(requireRole('admin'));

router.get('/audit', async (_req, res) => {
  const entries = await prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
  res.json({ entries });
});

router.get('/businesses', async (_req, res) => {
  const businesses = await prisma.business.findMany({ include: { _count: { select: { users: true } } } });
  res.json({ businesses });
});

module.exports = router;
