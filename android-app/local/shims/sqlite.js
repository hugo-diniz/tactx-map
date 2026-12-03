/* Remplace node:sqlite par sql.js (SQLite compilé en WebAssembly). Même interface : new DatabaseSync(fichier), exec, prepare(sql).run/get/all.
   Le module sql.js et les octets de la base sont fournis par le service worker (globalThis.__TMW) avant la création du serveur. */
const norm = (a) => a.flat().map((v) => (v === undefined ? null : typeof v === "boolean" ? +v : v));
class StatementSync {
  constructor(db, sql) { this.db = db; this.sql = sql; }
  _bind(st, params) { const p = norm(params); if (p.length) st.bind(p); }
  run(...params) {
    const st = this.db._d.prepare(this.sql);
    try { this._bind(st, params); while (st.step()); } finally { st.free(); }
    const changes = this.db._d.getRowsModified(), r = this.db._d.exec("SELECT last_insert_rowid()");
    return { changes, lastInsertRowid: r.length ? r[0].values[0][0] : 0 };
  }
  get(...params) { const st = this.db._d.prepare(this.sql); try { this._bind(st, params); return st.step() ? st.getAsObject() : undefined; } finally { st.free(); } }
  all(...params) { const st = this.db._d.prepare(this.sql), out = []; try { this._bind(st, params); while (st.step()) out.push(st.getAsObject()); } finally { st.free(); } return out; }
}
class DatabaseSync {
  constructor() { const { SQL, bytes } = globalThis.__TMW; this._d = bytes ? new SQL.Database(bytes) : new SQL.Database(); this._d.run("PRAGMA foreign_keys=ON"); globalThis.__TMW.db = this; }
  exec(sql) { this._d.exec(sql); }
  prepare(sql) { return new StatementSync(this, sql); }
  /* sauvegarde : sql.js referme puis rouvre la base pour l'exporter, ce qui remet les clés étrangères à l'état par défaut */
  export() { const b = this._d.export(); this._d.run("PRAGMA foreign_keys=ON"); return b; }
  close() { this._d.close(); }
}
module.exports = { DatabaseSync, StatementSync };
