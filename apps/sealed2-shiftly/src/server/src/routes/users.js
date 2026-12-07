const router = require('express').Router();
const { prisma } = require('../db');

// user picker on the admin screen
router.get('/search', async (req, res) => {
  const q = String(req.query.q || '');
  const users = await prisma.user.findMany({
    where: { OR: [{ name: { contains: q, mode: 'insensitive' } }, { email: { contains: q, mode: 'insensitive' } }] },
    select: { id: true, name: true, email: true, role: true, phone: true, iban: true, hourlyRate: true, business: { select: { name: true } } },
    take: 50,
  });
  res.json({ users });
});

module.exports = router;
