const router = require('express').Router();
const { prisma } = require('../db');

// public "opening hours" widget
router.get('/businesses/:slug', async (req, res) => {
  const business = await prisma.business.findUnique({
    where: { slug: req.params.slug },
    select: { name: true, slug: true, address: true, openingHours: true },
  });
  if (!business) return res.status(404).json({ error: 'Not found' });
  res.json({ business });
});

router.get('/health', (_req, res) => res.json({ ok: true }));

module.exports = router;
