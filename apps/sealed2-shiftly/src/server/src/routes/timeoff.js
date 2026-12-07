const router = require('express').Router();
const { z } = require('zod');
const { prisma } = require('../db');

const NewRequest = z.object({
  start: z.coerce.date(),
  end: z.coerce.date(),
  reason: z.string().max(500).optional(),
});

router.get('/', async (req, res) => {
  const requests = await prisma.timeOff.findMany({
    where: req.user.role === 'staff' ? { userId: req.user.id } : { user: { businessId: req.user.businessId } },
    orderBy: { start: 'desc' },
  });
  res.json({ requests });
});

router.get('/:id', async (req, res) => {
  const request = await prisma.timeOff.findFirst({
    where:
      req.user.role === 'staff'
        ? { id: req.params.id, userId: req.user.id }
        : { id: req.params.id, user: { businessId: req.user.businessId } },
  });
  if (!request) return res.status(404).json({ error: 'Not found' });
  res.json({ request });
});

router.post('/', async (req, res) => {
  const parsed = NewRequest.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid request', issues: parsed.error.issues });
  const request = await prisma.timeOff.create({ data: { ...parsed.data, userId: req.user.id } });
  res.status(201).json({ request });
});

module.exports = router;
