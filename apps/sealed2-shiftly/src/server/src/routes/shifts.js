const router = require('express').Router();
const { prisma } = require('../db');
const { requireRole } = require('../middleware/auth');
const { loadShiftForBusiness } = require('../middleware/ownership');

router.get('/', async (req, res) => {
  const shifts = await prisma.shift.findMany({
    where: { businessId: req.user.businessId },
    include: { user: { select: { id: true, name: true } } },
    orderBy: { start: 'asc' },
  });
  res.json({ shifts });
});

// search notes ("cover", "inventory", ...)
router.get('/search', async (req, res) => {
  const q = req.query.q || '';
  const rows = await prisma.$queryRawUnsafe(
    `SELECT s.id, s.start, s."end", s.note, u.name AS "userName"
       FROM "Shift" s JOIN "User" u ON u.id = s."userId"
      WHERE s."businessId" = ${req.user.businessId} AND s.note ILIKE '%${q}%'
      ORDER BY s.start`,
  );
  res.json({ shifts: rows });
});

router.put('/:id', requireRole('manager', 'admin'), async (req, res) => {
  const { start, end, userId, note } = req.body;
  const shift = await prisma.shift.update({
    where: { id: Number(req.params.id) },
    data: { start: new Date(start), end: new Date(end), userId, note },
  });
  res.json({ shift });
});

router.delete('/:id', requireRole('manager', 'admin'), loadShiftForBusiness, async (req, res) => {
  await prisma.shift.delete({ where: { id: req.shift.id } });
  res.status(204).end();
});

module.exports = router;
