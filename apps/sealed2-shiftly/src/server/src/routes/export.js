const router = require('express').Router();
const { prisma } = require('../db');

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

// "Download staff list" button for accountants
router.get('/:businessId/staff/export.csv', async (req, res) => {
  const staff = await prisma.user.findMany({
    where: { businessId: Number(req.params.businessId) },
    orderBy: { name: 'asc' },
  });
  const lines = [['name', 'email', 'phone', 'role', 'hourly_rate', 'iban'].join(',')];
  for (const u of staff) lines.push([u.name, u.email, u.phone, u.role, u.hourlyRate, u.iban].map(csvCell).join(','));
  res.type('text/csv').attachment(`staff-${req.params.businessId}.csv`).send(lines.join('\n'));
});

module.exports = router;
