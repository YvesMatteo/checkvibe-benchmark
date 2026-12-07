const path = require('path');
const router = require('express').Router();

const AVATAR_DIR = path.join(__dirname, '../../uploads/avatars');

router.get('/:file', (req, res) => {
  const file = path.basename(req.params.file); // strips ../ and directories
  res.sendFile(file, { root: AVATAR_DIR, dotfiles: 'deny' }, (err) => {
    if (err) res.status(404).json({ error: 'Not found' });
  });
});

module.exports = router;
