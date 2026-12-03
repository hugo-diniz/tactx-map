/* Données du compte TACTX MW, partagées par tout le site : préférences de personnalisation, favoris et historique (carte, bibliothèque).
   Tout est validé côté serveur (liste blanche, longueurs, plafonds) : le client n'est jamais cru sur parole. Aucune dépendance. */
"use strict";
const crypto = require("node:crypto");

const ACCENTS = { olive: "#a9b36c", amber: "#d9a441", blue: "#5aa7c4", red: "#d9685a", violet: "#a78bd4", sand: "#cdbb8a" };
const GLYPHS = ["★", "◆", "▲", "●", "✚", "◉", "⌖", "✦", "☗", "⬢"];
const PREF_DEF = {
  theme: "auto", lang: "auto", accent: "olive", size: "m", font: "brand", motion: "auto", contrast: "normal", density: "comfortable",
  call: "", glyph: "★", color: "olive", lib_view: "list", map_units: "", map_paper: "", map_orient: "", map_scale: 0, map_labels: "", map_ink: "", map_hill: "", map_cont: "",
};
const ENUM = {
  theme: ["auto", "light", "dark"], lang: ["auto", "fr", "en"], accent: Object.keys(ACCENTS), size: ["s", "m", "l", "xl"], font: ["brand", "system", "serif"],
  motion: ["auto", "reduce"], contrast: ["normal", "high"], density: ["comfortable", "compact"], color: Object.keys(ACCENTS), glyph: GLYPHS, lib_view: ["list", "mind"],
  map_units: ["", "metric", "imperial"], map_paper: ["", "letter", "a4", "a3"], map_orient: ["", "portrait", "landscape"], map_labels: ["", "sparse", "full"],
  map_ink: ["", "colour", "bw", "eco", "night"], map_hill: ["", "off", "soft", "sharp"], map_cont: ["", "off", "sparse", "full"],
};
const SCALES = [0, 5000, 10000, 15000, 24000, 25000, 48000, 50000, 100000, 200000, 250000];
const LIMITS = { "map-fav": 200, "map-hist": 100, "lib-fav": 300, "lib-hist": 100 };
const KINDS = Object.keys(LIMITS);
const HIST_KINDS = ["search", "pdf", "print", "garmin", "atak"];

const err = (m, code = 400) => Object.assign(new Error(m), { code });
const str = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const num = (v, lo, hi, d = 0) => { v = +v; return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };

/* Préférences : on ne garde que les clés connues avec des valeurs valides ; le reste est ignoré. */
function cleanPrefs(src, base = PREF_DEF) {
  const out = { ...base }; if (!src || typeof src !== "object") return out;
  for (const k of Object.keys(PREF_DEF)) {
    if (!(k in src)) continue; const v = src[k];
    if (k === "call") out.call = str(v, 24);
    else if (k === "map_scale") out.map_scale = SCALES.includes(+v) ? +v : 0;
    else if (ENUM[k] && ENUM[k].includes(v)) out[k] = v;
  }
  return out;
}

/* Éléments : chaque type a sa forme. Les liens de carte (« #s=… ») doivent rester un fragment de partage de la carte, rien d'autre. */
function cleanItem(kind, d) {
  d = d && typeof d === "object" ? d : {};
  if (kind === "map-fav" || kind === "map-hist") {
    const h = String(d.h || ""); if (h && !/^#s=[A-Za-z0-9+/=_-]{1,6000}$/.test(h)) throw err("Lien de carte invalide.");
    const c = Array.isArray(d.c) && d.c.length === 2 ? [num(d.c[0], -180, 180), num(d.c[1], -90, 90)] : null;
    const o = { label: str(d.label || d.name, 90), h, c, z: num(d.z, 0, 22, 12), pages: Math.round(num(d.pages, 0, 60)) };
    if (kind === "map-fav") { o.note = str(d.note, 240); if (!o.label) throw err("Donnez un nom au favori."); if (!o.h && !o.c) throw err("Favori vide."); }
    else { o.k = HIST_KINDS.includes(d.k) ? d.k : "search"; if (!o.label) throw err("Entrée vide."); }
    return o;
  }
  if (kind === "lib-fav" || kind === "lib-hist") { const o = { title: str(d.title, 160) }; if (!o.title) throw err("Titre manquant."); return o; }
  throw err("Type inconnu.", 404);
}
const cleanId = (id) => { id = String(id || ""); return /^[A-Za-z0-9_-]{1,48}$/.test(id) ? id : crypto.randomBytes(8).toString("base64url"); };

function createAccount({ db }) {
  db.exec(`CREATE TABLE IF NOT EXISTS learner_prefs (learner_id INTEGER PRIMARY KEY REFERENCES learners(id) ON DELETE CASCADE, data TEXT NOT NULL DEFAULT '{}', updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS learner_items (learner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE, kind TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, ts INTEGER NOT NULL, PRIMARY KEY(learner_id, kind, id));
    CREATE INDEX IF NOT EXISTS learner_items_ts ON learner_items(learner_id, kind, ts);`);
  const json = (s, d) => { try { return JSON.parse(s); } catch { return d; } };

  const prefs = (lid) => { const r = db.prepare("SELECT data FROM learner_prefs WHERE learner_id=?").get(lid); return cleanPrefs(r ? json(r.data, {}) : {}); };
  function setPrefs(lid, src) {
    const cur = prefs(lid), n = cleanPrefs({ ...cur, ...(src && typeof src === "object" ? src : {}) }, cur);
    db.prepare("INSERT INTO learner_prefs(learner_id,data,updated_at) VALUES(?,?,?) ON CONFLICT(learner_id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at").run(lid, JSON.stringify(n), new Date().toISOString()); return n;
  }
  const resetPrefs = (lid) => { db.prepare("DELETE FROM learner_prefs WHERE learner_id=?").run(lid); return prefs(lid); };

  const list = (lid, kind) => db.prepare("SELECT id,data,ts FROM learner_items WHERE learner_id=? AND kind=? ORDER BY ts DESC").all(lid, kind).map((r) => ({ id: r.id, ts: r.ts, ...json(r.data, {}) }));
  function put(lid, kind, b) {
    if (!KINDS.includes(kind)) throw err("Type inconnu.", 404);
    b = b && typeof b === "object" ? b : {}; const data = cleanItem(kind, b.data), id = cleanId(b.id), hist = kind.endsWith("hist");
    const ts = Math.min(Date.now() + 6e4, Math.max(0, Math.floor(+b.ts) || Date.now())), ex = db.prepare("SELECT 1 FROM learner_items WHERE learner_id=? AND kind=? AND id=?").get(lid, kind, id);
    if (hist) {                                                    // l'historique ne garde pas de doublon : même objet = on le remonte
      const key = kind === "lib-hist" ? data.title : (data.h || "") + "|" + data.label + "|" + data.k;
      for (const r of db.prepare("SELECT id,data FROM learner_items WHERE learner_id=? AND kind=?").all(lid, kind)) { const o = json(r.data, {}); if ((kind === "lib-hist" ? o.title : (o.h || "") + "|" + o.label + "|" + o.k) === key) db.prepare("DELETE FROM learner_items WHERE learner_id=? AND kind=? AND id=?").run(lid, kind, r.id); }
    } else if (kind === "lib-fav") { const dup = db.prepare("SELECT id,data FROM learner_items WHERE learner_id=? AND kind=?").all(lid, kind).find((r) => json(r.data, {}).title === data.title); if (dup && dup.id !== id) return { id: dup.id, ts, ...data }; }
    if (!ex && !hist && db.prepare("SELECT COUNT(*) n FROM learner_items WHERE learner_id=? AND kind=?").get(lid, kind).n >= LIMITS[kind]) throw err(`Limite de ${LIMITS[kind]} favoris atteinte : supprimez-en quelques-uns.`, 409);
    db.prepare("INSERT INTO learner_items(learner_id,kind,id,data,ts) VALUES(?,?,?,?,?) ON CONFLICT(learner_id,kind,id) DO UPDATE SET data=excluded.data, ts=excluded.ts").run(lid, kind, id, JSON.stringify(data), ts);
    if (hist) db.prepare("DELETE FROM learner_items WHERE learner_id=? AND kind=? AND id NOT IN (SELECT id FROM learner_items WHERE learner_id=? AND kind=? ORDER BY ts DESC LIMIT ?)").run(lid, kind, lid, kind, LIMITS[kind]);
    return { id, ts, ...data };
  }
  function del(lid, kind, id) { if (!KINDS.includes(kind)) throw err("Type inconnu.", 404); return id ? db.prepare("DELETE FROM learner_items WHERE learner_id=? AND kind=? AND id=?").run(lid, kind, String(id)).changes : db.prepare("DELETE FROM learner_items WHERE learner_id=? AND kind=?").run(lid, kind).changes; }
  const all = (lid) => ({ prefs: prefs(lid), items: Object.fromEntries(KINDS.map((k) => [k, list(lid, k)])) });

  /* Import à la connexion : fusionne ce que l'appareil avait déjà (hors connexion) sans rien écraser côté serveur ; les préférences du compte priment, sauf s'il n'en a jamais enregistré. */
  function importLocal(lid, b) {
    b = b && typeof b === "object" ? b : {}; let added = 0;
    if (b.prefs && typeof b.prefs === "object" && !db.prepare("SELECT 1 FROM learner_prefs WHERE learner_id=?").get(lid)) setPrefs(lid, b.prefs);
    for (const k of KINDS) { const arr = b.items && Array.isArray(b.items[k]) ? b.items[k].slice(0, LIMITS[k]) : [];
      for (const it of arr) { try { if (db.prepare("SELECT 1 FROM learner_items WHERE learner_id=? AND kind=? AND id=?").get(lid, k, cleanId(it && it.id))) continue; put(lid, k, { id: it.id, ts: it.ts, data: it }); added++; } catch { /* élément invalide ignoré */ } } }
    return added;
  }
  const exportAll = (lid, learner) => ({ app: "TACTX MW", exported: new Date().toISOString(), account: { name: learner.name, email: learner.email, created: learner.created_at.slice(0, 10) }, ...all(lid) });
  return { prefs, setPrefs, resetPrefs, list, put, del, all, importLocal, exportAll, KINDS, LIMITS, PREF_DEF, ACCENTS, cleanPrefs };
}
module.exports = { createAccount, PREF_DEF, ACCENTS, GLYPHS, LIMITS };
