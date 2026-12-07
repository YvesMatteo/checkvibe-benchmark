const db = require("../db");

const columnCache = new Map();
function columnsOf(table) {
  if (!columnCache.has(table)) {
    columnCache.set(table, new Set(db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name)));
  }
  return columnCache.get(table);
}

/** UPDATE <table> SET ... WHERE id = ? with every key of `changes` that is a real column. */
function updateRow(table, id, changes) {
  const cols = columnsOf(table);
  const keys = Object.keys(changes).filter((k) => cols.has(k) && k !== "id");
  if (keys.length === 0) return 0;
  const sql = `UPDATE ${table} SET ${keys.map((k) => `${k} = @${k}`).join(", ")} WHERE id = @id`;
  return db.prepare(sql).run({ ...Object.fromEntries(keys.map((k) => [k, changes[k]])), id }).changes;
}

module.exports = { updateRow };
