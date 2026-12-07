const router = require("express").Router();
const db = require("../db");
const { requireTeacher } = require("../middleware/roles");

router.use(requireTeacher);

router.get("/classes", (req, res) => {
  res.json({ classes: db.prepare("SELECT id, name FROM classes WHERE teacher_id = ?").all(req.user.sub) });
});

// Grade book: every student in the class with their quiz scores.
router.get("/classes/:id/grades", (req, res) => {
  const cls = db.prepare("SELECT id FROM classes WHERE id = ? AND teacher_id = ?").get(Number(req.params.id), req.user.sub);
  if (!cls) return res.status(404).json({ error: "Class not found" });
  const rows = db
    .prepare(`SELECT u.id, u.display_name, u.email, a.deck_id, a.score, a.finished_at
              FROM enrollments e JOIN users u ON u.id = e.user_id
              LEFT JOIN attempts a ON a.user_id = u.id
              WHERE e.class_id = ? ORDER BY u.display_name`)
    .all(Number(req.params.id));
  res.json({ grades: rows });
});

module.exports = router;
