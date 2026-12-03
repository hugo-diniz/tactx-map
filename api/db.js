/* Base SQLite (module intégré à Node 22, aucune dépendance) : notes de version, messages de contact, contenu et réglages du site. */
const { DatabaseSync } = require("node:sqlite"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const json = (s) => { try { const a = JSON.parse(s || "[]"); return Array.isArray(a) ? a : []; } catch { return []; } };
function open(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS learners (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, pw TEXT NOT NULL, sv INTEGER NOT NULL DEFAULT 0, read TEXT NOT NULL DEFAULT '{}', quiz TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL, last_login TEXT);
    CREATE TABLE IF NOT EXISTS mooc_certs (id TEXT PRIMARY KEY, name TEXT NOT NULL, pct REAL NOT NULL, carte REAL NOT NULL, survie REAL NOT NULL, mention INTEGER NOT NULL DEFAULT 0, course_version TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, revoked INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS mooc_attempts (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, finished_at TEXT, pct REAL, passed INTEGER NOT NULL DEFAULT 0, cert TEXT);
    CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY AUTOINCREMENT, version TEXT NOT NULL DEFAULT '', category TEXT NOT NULL DEFAULT 'new',
      title_fr TEXT NOT NULL DEFAULT '', title_en TEXT NOT NULL DEFAULT '', body_fr TEXT NOT NULL DEFAULT '', body_en TEXT NOT NULL DEFAULT '',
      published INTEGER NOT NULL DEFAULT 1, pinned INTEGER NOT NULL DEFAULT 0, date TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS subscribers (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL DEFAULT '', lang TEXT NOT NULL DEFAULT 'fr', status TEXT NOT NULL DEFAULT 'pending', source TEXT NOT NULL DEFAULT 'site', created_at TEXT NOT NULL, confirmed_at TEXT, unsub_at TEXT);
    CREATE TABLE IF NOT EXISTS newsletters (id INTEGER PRIMARY KEY AUTOINCREMENT, subject_fr TEXT NOT NULL DEFAULT '', subject_en TEXT NOT NULL DEFAULT '', body_fr TEXT NOT NULL DEFAULT '', body_en TEXT NOT NULL DEFAULT '', audience TEXT NOT NULL DEFAULT 'all', illustration TEXT NOT NULL DEFAULT 'relief', status TEXT NOT NULL DEFAULT 'draft', created_at TEXT NOT NULL, updated_at TEXT NOT NULL, sent_at TEXT, total INTEGER NOT NULL DEFAULT 0, ok INTEGER NOT NULL DEFAULT 0, failed INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS newsletter_sends (news_id INTEGER NOT NULL, sub_id INTEGER NOT NULL, status TEXT NOT NULL, error TEXT NOT NULL DEFAULT '', at TEXT NOT NULL, PRIMARY KEY (news_id, sub_id));
    CREATE TABLE IF NOT EXISTS pdfs (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, pub TEXT NOT NULL DEFAULT '', year INTEGER, org TEXT NOT NULL DEFAULT '', theme TEXT NOT NULL DEFAULT 'autres', tags TEXT NOT NULL DEFAULT '[]', lang TEXT NOT NULL DEFAULT 'fr',
      desc_fr TEXT NOT NULL DEFAULT '', desc_en TEXT NOT NULL DEFAULT '', licence TEXT NOT NULL DEFAULT '', size INTEGER NOT NULL DEFAULT 0, sha256 TEXT NOT NULL DEFAULT '', pages INTEGER NOT NULL DEFAULT 0, ocr_pages INTEGER NOT NULL DEFAULT 0, ocr_lang TEXT NOT NULL DEFAULT 'fra+eng', force_ocr INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending', progress INTEGER NOT NULL DEFAULT 0, error TEXT NOT NULL DEFAULT '', published INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, message TEXT NOT NULL, lang TEXT NOT NULL DEFAULT 'fr', handled INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);`);
  try { db.exec("CREATE VIRTUAL TABLE IF NOT EXISTS pdf_fts USING fts5(text, pdf_id UNINDEXED, page UNINDEXED, tokenize='unicode61 remove_diacritics 2')"); } catch { db.exec("CREATE TABLE IF NOT EXISTS pdf_fts (text TEXT, pdf_id INTEGER, page INTEGER)"); }   // SQLite sans FTS5 (application Android)
  for (const sql of ["ALTER TABLE mooc_certs ADD COLUMN learner_id INTEGER", "ALTER TABLE mooc_attempts ADD COLUMN learner_id INTEGER", "ALTER TABLE learners ADD COLUMN verified INTEGER NOT NULL DEFAULT 0", "ALTER TABLE learners ADD COLUMN role TEXT NOT NULL DEFAULT 'user'", "ALTER TABLE newsletters ADD COLUMN illustration TEXT NOT NULL DEFAULT 'relief'"]) { try { db.exec(sql); } catch { /* colonne déjà présente */ } }
  const get = (k) => { const r = db.prepare("SELECT value FROM settings WHERE key=?").get(k); return r ? r.value : null; };
  const set = (k, v) => db.prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(k, String(v));
  if (!get("secret")) set("secret", crypto.randomBytes(32).toString("hex"));
  if (db.prepare("SELECT COUNT(*) c FROM notes").get().c === 0 && process.env.NO_SEED !== "1") {
    const now = new Date().toISOString(), ins = db.prepare("INSERT INTO notes(version,category,date,title_fr,title_en,body_fr,body_en,published,created_at,updated_at) VALUES(?,?,?,?,?,?,?,1,?,?)");
    for (const [v, c, d, tf, te, bf, be] of [...require("./seed.js")].reverse()) ins.run(v, c, d, tf, te, bf, be, now, now);
  }
  /* versionnage 2 : avant la bibliothèque, 1.x ; ensuite 2.x. Renumérote les anciennes notes d'origine (v1…v9) et ajoute les entrées manquantes. */
  if (get("versioning") !== "2" && process.env.NO_SEED !== "1") {
    const OLD = { v1: "1.0.0", v4: "1.1.0", v5: "1.2.0", v6: "1.3.0", v7: "1.4.0", v8: "1.5.0", v9: "1.6.0" }, have = new Set(db.prepare("SELECT version FROM notes").all().map((r) => r.version));
    for (const [o, n] of Object.entries(OLD)) if (have.has(o) && !have.has(n)) db.prepare("UPDATE notes SET version=? WHERE version=?").run(n, o);
    set("versioning", "2");
  }
  /* notes d'origine : chaque entrée de seed.js est ajoutée une seule fois (même après une mise à jour), sauf si elle a été supprimée depuis */
  if (process.env.NO_SEED !== "1") {
    const seeded = new Set(json(get("seeded"))), have = new Set(db.prepare("SELECT version FROM notes").all().map((r) => r.version)), now = new Date().toISOString(), ins = db.prepare("INSERT INTO notes(version,category,date,title_fr,title_en,body_fr,body_en,published,created_at,updated_at) VALUES(?,?,?,?,?,?,?,1,?,?)"), all = [...require("./seed.js")].reverse();
    for (const [v, c, dt, tf, te, bf, be] of all) { if (seeded.has(v)) continue; if (!have.has(v)) ins.run(v, c, dt, tf, te, bf, be, now, now); seeded.add(v); }
    set("seeded", JSON.stringify([...seeded]));
  }
  return { db, get, set };
}
module.exports = { open };
