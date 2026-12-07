const { prisma } = require('../db');

/** Loads req.params.id as a shift of the caller's business into req.shift, 404 otherwise. */
async function loadShiftForBusiness(req, res, next) {
  const shift = await prisma.shift.findFirst({
    where: { id: Number(req.params.id), businessId: req.user.businessId },
  });
  if (!shift) return res.status(404).json({ error: 'Shift not found' });
  req.shift = shift;
  next();
}

module.exports = { loadShiftForBusiness };
