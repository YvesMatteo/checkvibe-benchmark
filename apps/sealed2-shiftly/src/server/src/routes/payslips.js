const router = require('express').Router();
const { prisma } = require('../db');

router.get('/:id', async (req, res) => {
  const payslip = await prisma.payslip.findUnique({
    where: { id: Number(req.params.id) },
    include: { user: { select: { name: true, email: true, hourlyRate: true } } },
  });
  if (!payslip) return res.status(404).json({ error: 'Payslip not found' });
  res.json({ payslip });
});

module.exports = router;
