/* Bibliothèque de PDF déposés par l'administrateur : stockage sur disque (volume /data/pdfs), métadonnées et texte intégral dans SQLite (FTS5), OCR en tâche de fond. */
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { extract, tools, LANG } = require("./ocr.js");
const MAX_BYTES = (+process.env.MAX_PDF_MB || 150) * 1024 * 1024, MAX_OCR = +process.env.OCR_MAX_PAGES || 400;
const str = (v, n) => String(v == null ? "" : v).slice(0, n);
const slug = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
function createLibrary({ db, dir, log = () => {}, autostart = true }) {
  fs.mkdirSync(dir, { recursive: true });
  const fileOf = (id) => path.join(dir, `${+id}.pdf`);
  const row = (id) => db.prepare("SELECT * FROM pdfs WHERE id=?").get(+id);
  const tagsOf = (r) => { try { const a = JSON.parse(r.tags); return Array.isArray(a) ? a : []; } catch { return []; } };
  const adminOut = (r) => ({ id: r.id, title: r.title, pub: r.pub, year: r.year, org: r.org, theme: r.theme, tags: tagsOf(r), lang: r.lang, desc_fr: r.desc_fr, desc_en: r.desc_en, licence: r.licence, size: r.size, pages: r.pages, ocr_pages: r.ocr_pages, ocr_lang: r.ocr_lang, force_ocr: !!r.force_ocr, status: r.status, progress: r.progress, error: r.error, published: !!r.published, created_at: r.created_at, updated_at: r.updated_at });
  /* forme « document du catalogue » pour la page publique */
  const publicOut = (r) => ({ id: "u" + r.id, pub: r.pub, title: r.title, short: { fr: r.title, en: r.title }, theme: r.theme, tags: tagsOf(r).map((t) => t.id), year: r.year || null, org: r.org, lang: r.lang, url: `api/library/file/${r.id}`, host: "TACTX MW",
    d: { fr: r.desc_fr || r.desc_en, en: r.desc_en || r.desc_fr }, licence: { fr: r.licence, en: r.licence }, source: "upload", pages: r.pages, fulltext: r.status === "done" });
  /* étiquettes enregistrées sous la forme {id, label} */
  const normTags = (a) => { const seen = new Set(), out = []; for (const t of Array.isArray(a) ? a : []) { const label = str(typeof t === "string" ? t : t && t.label, 40).trim(), id = slug(typeof t === "string" ? t : (t && t.id) || label); if (id && label && !seen.has(id) && out.length < 12) { seen.add(id); out.push({ id, label }); } } return out; };

  /* file d'attente : un seul traitement à la fois */
  let queue = [], busy = false;
  async function work(id) {
    const r = row(id); if (!r) return; const set = (c) => { const k = Object.keys(c); db.prepare(`UPDATE pdfs SET ${k.map((x) => x + "=?").join(",")},updated_at=? WHERE id=?`).run(...k.map((x) => c[x]), new Date().toISOString(), id); };
    set({ status: "processing", progress: 0, error: "" });
    try {
      let last = 0; const res = await extract(fileOf(id), { lang: r.ocr_lang, force: !!r.force_ocr, maxOcr: MAX_OCR, onProgress: (i, n) => { const p = Math.round(i * 100 / n); if (p !== last) { last = p; set({ progress: p, pages: n }); } } });
      db.exec("BEGIN"); try { db.prepare("DELETE FROM pdf_fts WHERE pdf_id=?").run(id); const ins = db.prepare("INSERT INTO pdf_fts(text,pdf_id,page) VALUES (?,?,?)"); for (const p of res.pages) if (p.text) ins.run(p.text, id, p.page); db.exec("COMMIT"); } catch (e) { db.exec("ROLLBACK"); throw e; }
      const chars = res.pages.reduce((a, p) => a + p.text.length, 0);
      set({ status: "done", progress: 100, pages: res.total, ocr_pages: res.ocrPages, error: chars < 40 ? "Aucun texte trouvé : le document est peut-être une image sans OCR possible." : res.skipped ? `OCR limité à ${MAX_OCR} pages : ${res.skipped} pages non indexées.` : "" });
    } catch (e) { set({ status: "failed", error: str(e.message, 300) }); log(`[tactx-mw] OCR ${id} : ${e.message}`); }
  }
  async function pump() { if (busy) return; busy = true; try { while (queue.length) await work(queue.shift()); } finally { busy = false; } }
  const enqueue = (id) => { if (!queue.includes(+id)) queue.push(+id); db.prepare("UPDATE pdfs SET status='pending',progress=0,error='' WHERE id=? AND status!='processing'").run(+id); if (autostart) pump(); };
  const idle = async () => { while (busy || queue.length) await new Promise((r) => setTimeout(r, 50)); };
  if (autostart) for (const r of db.prepare("SELECT id FROM pdfs WHERE status IN ('pending','processing')").all()) queue.push(r.id), setImmediate(pump);

  /* dépôt : le corps de la requête est le PDF lui-même (application/pdf), écrit en flux sur le disque */
  function receive(req, q) {
    return new Promise((ok, ko) => {
      const declared = +req.headers["content-length"] || 0; if (declared > MAX_BYTES) return ko(Object.assign(new Error(`Fichier trop volumineux (maximum ${Math.round(MAX_BYTES / 1048576)} Mo).`), { code: 413 }));
      const now = new Date().toISOString(), name = str(q.get("name"), 200).replace(/\.pdf$/i, "").replace(/[_]+/g, " ").trim(), lang = LANG.test(q.get("ocr_lang") || "") ? q.get("ocr_lang") : "fra+eng";
      const r = db.prepare("INSERT INTO pdfs(title,ocr_lang,force_ocr,created_at,updated_at) VALUES (?,?,?,?,?)").run(str(q.get("title") || name || "Sans titre", 200), lang, q.get("force_ocr") === "1" ? 1 : 0, now, now), id = Number(r.lastInsertRowid);
      const tmp = fileOf(id) + ".part", out = fs.createWriteStream(tmp), h = crypto.createHash("sha256"); let n = 0, head = Buffer.alloc(0), failed = false;
      const fail = (e) => { if (failed) return; failed = true; out.destroy(); fs.rmSync(tmp, { force: true }); db.prepare("DELETE FROM pdfs WHERE id=?").run(id); ko(e); };
      req.on("data", (c) => { n += c.length; if (n > MAX_BYTES) { fail(Object.assign(new Error("Fichier trop volumineux."), { code: 413 })); req.destroy(); return; } if (head.length < 5) head = Buffer.concat([head, c]).subarray(0, 5); h.update(c); });
      req.pipe(out); req.on("error", fail); out.on("error", fail);
      out.on("finish", () => { if (failed) return; if (head.toString("latin1") !== "%PDF-") return fail(Object.assign(new Error("Ce fichier n'est pas un PDF."), { code: 400 }));
        fs.renameSync(tmp, fileOf(id)); db.prepare("UPDATE pdfs SET size=?,sha256=?,updated_at=? WHERE id=?").run(n, h.digest("hex"), new Date().toISOString(), id); ok(row(id)); });
    });
  }
  function update(id, b) {
    const r = row(id); if (!r) return null; const t = str(b.title, 200).trim(); if (!t) throw Object.assign(new Error("Le titre est requis."), { code: 400 });
    const y = parseInt(b.year, 10), theme = slug(b.theme) || "autres";
    db.prepare("UPDATE pdfs SET title=?,pub=?,year=?,org=?,theme=?,tags=?,lang=?,desc_fr=?,desc_en=?,licence=?,published=?,updated_at=? WHERE id=?").run(t, str(b.pub, 60).trim(), y >= 1000 && y <= 2100 ? y : null, str(b.org, 160).trim(), theme, JSON.stringify(normTags(b.tags)), ["fr", "en", "de", "es", "it", "other"].includes(b.lang) ? b.lang : "fr", str(b.desc_fr, 1500), str(b.desc_en, 1500), str(b.licence, 400), b.published ? 1 : 0, new Date().toISOString(), +id);
    return row(id);
  }
  function remove(id) { const r = row(id); if (!r) return false; queue = queue.filter((x) => x !== +id); db.prepare("DELETE FROM pdf_fts WHERE pdf_id=?").run(+id); db.prepare("DELETE FROM pdfs WHERE id=?").run(+id); fs.rmSync(fileOf(id), { force: true }); return true; }
  function reprocess(id, b) { const r = row(id); if (!r) return null; const lang = LANG.test(b.ocr_lang || "") ? b.ocr_lang : r.ocr_lang; db.prepare("UPDATE pdfs SET ocr_lang=?,force_ocr=? WHERE id=?").run(lang, b.force_ocr ? 1 : 0, +id); enqueue(id); return row(id); }
  /* recherche plein texte : « mots* » combinés par ET, accents ignorés ; renvoie les meilleurs passages */
  function search(q, { admin = false, limit = 60 } = {}) {
    const toks = String(q || "").normalize("NFC").split(/[^\p{L}\p{N}]+/u).filter((t) => t.length >= 2).slice(0, 8); if (!toks.length) return [];
    const m = toks.map((t) => `"${t}"*`).join(" ");
    let rows = []; try { rows = db.prepare(`SELECT f.pdf_id id, f.page page, snippet(pdf_fts,0,'[[',']]',' … ',14) snip, rank FROM pdf_fts f JOIN pdfs p ON p.id=f.pdf_id WHERE pdf_fts MATCH ? ${admin ? "" : "AND p.published=1"} ORDER BY rank LIMIT ?`).all(m, limit); } catch { /* pas de FTS5 : aucun résultat plein texte */ }
    const seen = new Map(); for (const r of rows) { const k = "u" + r.id; if (!seen.has(k)) seen.set(k, { id: k, hits: [] }); const o = seen.get(k); if (o.hits.length < 3) o.hits.push({ page: Number(r.page), snippet: r.snip }); }
    return [...seen.values()];
  }
  const list = (admin) => db.prepare(`SELECT * FROM pdfs ${admin ? "" : "WHERE published=1"} ORDER BY id DESC`).all();
  const publicData = () => { const rs = list(false), tags = {}; for (const r of rs) for (const t of tagsOf(r)) tags[t.id] = t.label; return { docs: rs.map(publicOut), tags }; };
  /* service du fichier, avec prise en charge des plages d'octets (lecture progressive dans le lecteur PDF) */
  function serve(req, res, id, admin) {
    const r = row(id); if (!r || (!r.published && !admin) || !fs.existsSync(fileOf(id))) { res.writeHead(404, { "content-type": "text/plain" }); return res.end("404"); }
    const size = fs.statSync(fileOf(id)).size, rg = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ""); let s = 0, e = size - 1, code = 200;
    if (rg && (rg[1] || rg[2])) { if (rg[1]) { s = +rg[1]; if (rg[2]) e = Math.min(+rg[2], size - 1); } else { s = Math.max(0, size - +rg[2]); } if (s > e || s >= size) { res.writeHead(416, { "content-range": `bytes */${size}` }); return res.end(); } code = 206; }
    const fname = (slug(r.title) || "document") + ".pdf";
    res.writeHead(code, { "content-type": "application/pdf", "content-length": e - s + 1, "accept-ranges": "bytes", "content-disposition": `inline; filename="${fname}"`, "x-content-type-options": "nosniff", "content-security-policy": "sandbox", ...(code === 206 ? { "content-range": `bytes ${s}-${e}/${size}` } : {}) });
    fs.createReadStream(fileOf(id), { start: s, end: e }).pipe(res);
  }
  return { receive, update, remove, reprocess, enqueue, search, list, adminOut, publicData, serve, row, idle, tools, normTags };
}
module.exports = { createLibrary, slug };
