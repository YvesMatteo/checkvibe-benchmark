const router = require('express').Router();
const { prisma } = require('../db');

const publicUser = ({ passwordHash, ...u }) => u;

router.get('/', (req, res) => res.json({ user: publicUser(req.user) }));

// profile screen: name, phone, avatar, IBAN for payslips
router.patch('/', async (req, res) => {
  const user = await prisma.user.update({ where: { id: req.user.id }, data: req.body });
  res.json({ user: publicUser(user) });
});

router.get('/payslips', async (req, res) => {
  const payslips = await prisma.payslip.findMany({
    where: { userId: req.user.id },
    orderBy: { period: 'desc' },
    select: { id: true, period: true, grossCents: true, netCents: true },
  });
  res.json({ payslips });
});

module.exports = router;
