/* API TACTX MW : notes de version publiques + portail d'administration (connexion par mot de passe, session signée). Node 22, aucune dépendance. */
const { createLibrary } = require("./library.js"), { createSystem } = require("./system.js"), { createMooc } = require("./mooc.js"), { createAccount } = require("./account.js"), { createMailer } = require("./mail.js"), { createStage } = require("./stage.js"), { createNewsletter } = require("./newsletter.js"), VERSION = require("./version.js");
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto"), { open } = require("./db.js");
/* contenu par défaut du site (une seule source, partagée avec le site statique) : variable CONTENT_FILE, sinon ./content.default.json (Docker) ou ../content/default.json (dépôt) */
const DEFAULTS = (() => { for (const f of [process.env.CONTENT_FILE, path.join(__dirname, "content.default.json"), path.join(__dirname, "..", "content", "default.json")]) { try { if (f) return JSON.parse(fs.readFileSync(f, "utf8")); } catch { /* suivant */ } } return {}; })();
const KINDS = ["test", "join", "fund", "meet", "library", "other"];
const CATS = ["new", "improvement", "fix", "security", "info"], SESSION_H = 12;

function createServer({ file = process.env.DB_FILE || "/data/tactx.db", adminPassword = process.env.ADMIN_PASSWORD, adminEmail = process.env.ADMIN_EMAIL || "admin@tactx.local", log = console.log, ocr = true } = {}) {
  const { db, get, set } = open(file), secret = get("secret"), lib = createLibrary({ db, dir: path.join(path.dirname(file), "pdfs"), log, autostart: ocr }), sys = createSystem({ db, file, log, auto: ocr });
  let mooc = null;
  const sign = (s) => crypto.createHmac("sha256", secret).update(s).digest("base64url");
  /* e-mail : actif seulement si SMTP_HOST et PUBLIC_URL sont définis (les liens envoyés ne doivent jamais être construits à partir d'un en-tête Host fourni par le client) */
  let mail = createMailer(process.env, log); const BASE = String(process.env.PUBLIC_URL || "").replace(/\/$/, "");
  if (mail.enabled && !/^https?:\/\/[^\s/]+/.test(BASE)) { log("[tactx-mw] SMTP_HOST défini mais PUBLIC_URL absent : e-mails désactivés (définissez PUBLIC_URL=https://votre-domaine)."); mail = { enabled: false }; }
  mooc = createMooc({ db, sign, log, mail });
  const acct = createAccount({ db }), nl = createNewsletter({ db, sign, mail, base: BASE, log });
  const stage = process.env.LOCAL_APP === "1" ? null : createStage({ db, get, set, mail, base: BASE, log, env: process.env, auto: ocr, defaultTo: /\.(local|invalid|test)$/i.test(adminEmail) ? "" : adminEmail });   // veille de stages (page cachée /stage) : absente de l'application Android autonome
  const nlHits = new Map();                                                   // abonnements publics : 10 tentatives par IP et par heure
  const nlLimit = (ip) => { const f = (nlHits.get(ip) || []).filter((t) => Date.now() - t < 3600e3); f.push(Date.now()); nlHits.set(ip, f); return f.length > 10; };
  if (mooc && process.env.LOCAL_APP !== "1") mooc.ensureAdmin(adminEmail, adminPassword, log);
  const cookies = (req) => Object.fromEntries(String(req.headers.cookie || "").split(/;\s*/).filter(Boolean).map((c) => { const i = c.indexOf("="); return [c.slice(0, i), decodeURIComponent(c.slice(i + 1))]; }));
  const adminOf = (req) => { const u = mooc && mooc.fromToken(cookies(req).tmw_learner); return u && u.role === "admin" ? u : null; };   // l'administrateur est un compte comme les autres, avec le rôle « admin »
  const ipOf = (req) => String(req.headers["x-real-ip"] || req.socket.remoteAddress || "");

  const out = (res, code, obj, headers = {}) => { const b = JSON.stringify(obj); res.writeHead(code, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers }); res.end(b); };
  const body = (req) => new Promise((ok, ko) => { let n = 0; const c = []; req.on("data", (d) => { n += d.length; if (n > 200e3) { ko(Object.assign(new Error("trop volumineux"), { code: 413 })); req.destroy(); } else c.push(d); }); req.on("end", () => { try { ok(c.length ? JSON.parse(Buffer.concat(c).toString()) : {}); } catch { ko(Object.assign(new Error("JSON invalide"), { code: 400 })); } }); });
  const str = (v, max) => String(v == null ? "" : v).slice(0, max);
  const clean = (b) => {
    const n = { version: str(b.version, 24).trim(), category: CATS.includes(b.category) ? b.category : "info", date: /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? b.date : new Date().toISOString().slice(0, 10),
      title_fr: str(b.title_fr, 160).trim(), title_en: str(b.title_en, 160).trim(), body_fr: str(b.body_fr, 20000), body_en: str(b.body_en, 20000), published: b.published ? 1 : 0, pinned: b.pinned ? 1 : 0 };
    if (!n.title_fr && !n.title_en) throw Object.assign(new Error("Un titre (FR ou EN) est requis."), { code: 400 });
    return n;
  };
  const content = () => { const c = { ...DEFAULTS }; for (const k of Object.keys(DEFAULTS)) { try { const v = get("content:" + k); if (v) c[k] = JSON.parse(v); } catch { /* valeur ignorée */ } } return c; };
  const sends = new Map();                                                    // anti-spam : 5 messages par IP et par heure
  const tooMany = (ip) => { const f = (sends.get(ip) || []).filter((t) => Date.now() - t < 3600e3); sends.set(ip, f); return f.length >= 5; };
  const rowOut = (r) => ({ ...r, published: !!r.published, pinned: !!r.pinned });
  const SEL = "id,version,category,date,title_fr,title_en,body_fr,body_en,published,pinned,created_at,updated_at";

  const handler = async (req, res) => {
    try {
      const u = new URL(req.url, "http://x"), p = u.pathname.replace(/\/+$/, "") || "/", m = req.method;
      if (p === "/api/health") return out(res, 200, { ok: true, version: VERSION });
      if (p === "/api/notes" && m === "GET") { const lim = Math.min(200, Math.max(1, +u.searchParams.get("limit") || 100));
        return out(res, 200, db.prepare(`SELECT ${SEL} FROM notes WHERE published=1 ORDER BY pinned DESC, date DESC, id DESC LIMIT ?`).all(lim).map(rowOut)); }
      if (p === "/api/site" && m === "GET") return out(res, 200, { banner_fr: get("banner_fr") || "", banner_en: get("banner_en") || "", version: get("map_version") || "", suite: VERSION });
      if (p === "/api/library" && m === "GET") return out(res, 200, lib.publicData());
      if (p === "/api/library/search" && m === "GET") return out(res, 200, lib.search(u.searchParams.get("q"), { admin: false }));
      const lf = p.match(/^\/api\/library\/file\/(\d+)$/); if (lf && m === "GET") return lib.serve(req, res, +lf[1], !!adminOf(req));
      if (p === "/api/content" && m === "GET") return out(res, 200, content());
      if (p === "/api/contact" && m === "POST") { const ip = ipOf(req), b = await body(req);
        if (b.website) return out(res, 200, { ok: true });                    // champ piège rempli par les robots : on fait semblant d'accepter
        if (tooMany(ip)) return out(res, 429, { error: "Trop de messages envoyés. Réessayez plus tard." });
        const e = { kind: KINDS.includes(b.kind) ? b.kind : "other", name: str(b.name, 120).trim(), email: str(b.email, 200).trim(), message: str(b.message, 4000).trim(), lang: b.lang === "en" ? "en" : "fr" };
        if (!e.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.email) || e.message.length < 5) return out(res, 400, { error: e.lang === "en" ? "Please fill in your name, a valid email and a message." : "Renseignez votre nom, un e-mail valide et un message." });
        db.prepare("DELETE FROM messages WHERE id NOT IN (SELECT id FROM messages ORDER BY id DESC LIMIT 999)").run();
        db.prepare("INSERT INTO messages(kind,name,email,message,lang,created_at) VALUES(?,?,?,?,?,?)").run(e.kind, e.name, e.email, e.message, e.lang, new Date().toISOString()); sends.get(ip).push(Date.now()); return out(res, 201, { ok: true }); }
      if (p.startsWith("/api/newsletter/")) {                                    // newsletter : abonnement public, confirmation, désabonnement (jeton signé dans le lien reçu par e-mail)
        if (p === "/api/newsletter/config" && m === "GET") return out(res, 200, { enabled: nl.enabled });
        if (p === "/api/newsletter/unsubscribe" && m === "GET") { res.writeHead(302, { location: `${BASE || ""}/newsletter/?unsub=${encodeURIComponent(u.searchParams.get("t") || "")}` }); return res.end(); }
        if (p === "/api/newsletter/unsubscribe" && m === "POST") { let t = u.searchParams.get("t"); const ct = req.headers["content-type"] || ""; if (!t && /^application\/json/.test(ct)) t = (await body(req)).t; else if (m === "POST") req.resume();   // « un clic » (RFC 8058) : POST sans JSON, jeton dans l'URL
          return out(res, 200, nl.unsubscribe(t)); }
        if (m !== "GET" && !/^application\/json/.test(req.headers["content-type"] || "")) return out(res, 415, { error: "Content-Type JSON requis." });
        if (p === "/api/newsletter/subscribe" && m === "POST") { const b = await body(req); if (b.website) return out(res, 200, { ok: true, pending: true });
          if (nlLimit(ipOf(req))) return out(res, 429, { error: "Trop de tentatives. Réessayez plus tard." });
          const r = await nl.subscribe({ email: b.email, name: b.name, lang: b.lang, source: "site" }); return out(res, 200, { ok: true, pending: r.pending }); }
        if (p === "/api/newsletter/confirm" && m === "POST") return out(res, 200, nl.confirm((await body(req)).t));
        return out(res, 404, { error: "Introuvable." });
      }
      if (p.startsWith("/api/me/") && mooc) {                                    // données du compte, utilisables sur tout le site
        const L = mooc.fromToken(cookies(req).tmw_learner);
        if (m !== "GET" && !/^application\/json/.test(req.headers["content-type"] || "")) return out(res, 415, { error: "Content-Type JSON requis." });
        if (p === "/api/me/session" && m === "GET") return out(res, 200, L ? { user: { name: L.name, admin: L.role === "admin" }, prefs: acct.prefs(L.id), mail: mooc.mailEnabled() } : { user: null, mail: mooc.mailEnabled() }, { "cache-control": "no-store" });
        if (!L) return out(res, 401, { error: "Non connecté." });
        if (p === "/api/me/newsletter" && m === "GET") { const r = nl.forEmail(L.email); return out(res, 200, { enabled: nl.enabled, status: r ? r.status : "none" }); }
        if (p === "/api/me/newsletter" && m === "PUT") { if (!nl.enabled) return out(res, 503, { error: "Newsletter indisponible." }); const b = await body(req);
          if (b.subscribe) { const r = await nl.subscribe({ email: L.email, name: L.name, lang: b.lang, source: "compte", verified: !!L.verified }); return out(res, 200, { status: r.pending ? "pending" : "active" }); }
          nl.unsubEmail(L.email); return out(res, 200, { status: "unsub" }); }
        const im = p.match(/^\/api\/me\/items\/([a-z-]{1,12})(?:\/([A-Za-z0-9_-]{1,48}))?$/);
        if (p === "/api/me/data" && m === "GET") return out(res, 200, acct.all(L.id));
        if (p === "/api/me/prefs" && m === "PUT") return out(res, 200, { prefs: acct.setPrefs(L.id, await body(req)) });
        if (p === "/api/me/prefs" && m === "DELETE") return out(res, 200, { prefs: acct.resetPrefs(L.id) });
        if (p === "/api/me/import" && m === "POST") { const n = acct.importLocal(L.id, await body(req)); return out(res, 200, { added: n, ...acct.all(L.id) }); }
        if (p === "/api/me/export" && m === "GET") { res.writeHead(200, { "content-type": "application/json; charset=utf-8", "content-disposition": 'attachment; filename="tactx-mon-compte.json"', "cache-control": "no-store", "x-content-type-options": "nosniff" }); return res.end(JSON.stringify(acct.exportAll(L.id, L), null, 1)); }
        if (im && m === "POST" && !im[2]) return out(res, 201, { item: acct.put(L.id, im[1], await body(req)) });
        if (im && m === "DELETE") return out(res, 200, { removed: acct.del(L.id, im[1], im[2]) });
        return out(res, 404, { error: "Introuvable." });
      }
      if (p.startsWith("/api/mooc/")) {
        if (!mooc) return out(res, 503, { error: "Le MOOC n'est pas disponible." });
        const ip = ipOf(req), qm = p.match(/^\/api\/mooc\/quiz\/([a-z0-9-]+)$/), vm = p.match(/^\/api\/mooc\/verify\/([A-Za-z0-9-]{1,24})$/), pm = p.match(/^\/api\/mooc\/cert\/([A-Za-z0-9-]{1,24})\.pdf$/);
        const L = mooc.fromToken(cookies(req).tmw_learner), sec = req.headers["x-forwarded-proto"] === "https" ? "; Secure" : "";
        const setSess = (r) => ({ "set-cookie": `tmw_learner=${encodeURIComponent(mooc.ltoken(r))}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${30 * 86400}${sec}` });
        if (m !== "GET" && !/^application\/json/.test(req.headers["content-type"] || "")) return out(res, 415, { error: "Content-Type JSON requis." });
        if (p === "/api/mooc/course" && m === "GET") { res.writeHead(200, { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=300", "x-content-type-options": "nosniff" }); return res.end(u.searchParams.get("lang") === "en" && mooc.hasEn() ? mooc.pubEnJson() : mooc.pubJson); }
        if (p === "/api/mooc/register" && m === "POST") { const b = await body(req), id = mooc.register(b, ip), r = db.prepare("SELECT * FROM learners WHERE id=?").get(id); if (mooc.mailEnabled()) { try { mooc.sendVerify(r, BASE, b.lang); } catch { /* l'inscription reste valide ; le lien peut être redemandé */ } } return out(res, 201, mooc.me(r), setSess(r)); }
        if (p === "/api/mooc/verify/send" && m === "POST") { if (!L) return out(res, 401, { error: "Non connecté." }); const b = await body(req); return out(res, 200, { sent: mooc.sendVerify(L, BASE, b.lang) }); }
        if (p === "/api/mooc/verify/confirm" && m === "POST") { const r = mooc.confirmEmail((await body(req)).token); return out(res, 200, { ok: true, name: r.name }); }
        if (p === "/api/mooc/password/forgot" && m === "POST") { const b = await body(req); mooc.forgot(b, ip, BASE, b.lang); return out(res, 200, { ok: true }); }
        if (p === "/api/mooc/password/reset" && m === "POST") { mooc.resetWithToken(await body(req)); return out(res, 200, { ok: true }); }
        if (p === "/api/mooc/login" && m === "POST") { const r = mooc.login(await body(req), ip); return out(res, 200, mooc.me(r), setSess(r)); }
        if (p === "/api/mooc/logout" && m === "POST") return out(res, 200, { ok: true }, { "set-cookie": "tmw_learner=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0" });
        if (p === "/api/mooc/session" && m === "GET") return out(res, 200, { user: L ? mooc.me(L) : null, mail: mooc.mailEnabled() });
        if (p === "/api/mooc/me" && m === "GET") return L ? out(res, 200, mooc.me(L)) : out(res, 401, { error: "Non connecté." });
        if (p === "/api/mooc/progress" && m === "PUT") { if (!L) return out(res, 401, { error: "Non connecté." }); const b = await body(req); mooc.saveRead(L, b.read); return out(res, 200, mooc.me(db.prepare("SELECT * FROM learners WHERE id=?").get(L.id))); }
        if (p === "/api/mooc/profile" && m === "PUT") { if (!L) return out(res, 401, { error: "Non connecté." }); mooc.setProfile(L, await body(req)); return out(res, 200, mooc.me(db.prepare("SELECT * FROM learners WHERE id=?").get(L.id))); }
        if (p === "/api/mooc/password" && m === "POST") { if (!L) return out(res, 401, { error: "Non connecté." }); const r = mooc.setPassword(L, await body(req)); return out(res, 200, { ok: true }, setSess(r)); }
        if (p === "/api/mooc/account/delete" && m === "POST") { if (!L) return out(res, 401, { error: "Non connecté." }); mooc.removeAccount(L, await body(req)); return out(res, 200, { ok: true }, { "set-cookie": "tmw_learner=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0" }); }
        if (qm && m === "POST") { const b = await body(req), r = mooc.quiz(qm[1], b.answers, L, b.lang); return r ? out(res, 200, r) : out(res, 404, { error: "Module inconnu." }); }
        if (p === "/api/mooc/exam/start" && m === "POST") { const b = await body(req); return out(res, 200, mooc.start(L, ip, b.lang)); }
        if (p === "/api/mooc/exam/submit" && m === "POST") { const b = await body(req); return out(res, 200, mooc.submit(b.token, b.answers, ip, b.lang)); }
        if (vm && m === "GET") return out(res, 200, mooc.verify(vm[1], ip));
        if (pm && m === "GET") { const origin = process.env.PUBLIC_URL || `${req.headers["x-forwarded-proto"] === "https" ? "https" : "http"}://${String(req.headers["x-forwarded-host"] || req.headers.host || "localhost").replace(/[^A-Za-z0-9.:\-\[\]]/g, "")}`, pdf = mooc.certPdfFor(pm[1], origin.replace(/\/+$/, "")); if (!pdf) return out(res, 404, { error: "Attestation introuvable ou révoquée." }); res.writeHead(200, { "content-type": "application/pdf", "content-disposition": `attachment; filename="attestation-tactx-field-${pm[1].toUpperCase()}.pdf"`, "content-length": pdf.length, "cache-control": "no-store", "x-content-type-options": "nosniff" }); return res.end(pdf); }
        return out(res, 404, { error: "Introuvable." });
      }
      if (p.startsWith("/api/admin")) {
        { const lu = mooc && mooc.fromToken(cookies(req).tmw_learner); if (!lu) return out(res, 401, { error: "Non connecté." }); if (lu.role !== "admin") return out(res, 403, { error: "Ce compte n'est pas administrateur." }); }
        if (m !== "GET" && !/^application\/json/.test(req.headers["content-type"] || "") && !(p === "/api/admin/library/upload" && /^application\/pdf/.test(req.headers["content-type"] || ""))) return out(res, 415, { error: "JSON requis." });          // protection CSRF supplémentaire (SameSite=Strict déjà actif)
        if (p === "/api/admin/me") { const u = adminOf(req); return out(res, 200, { ok: true, name: u.name, email: u.email }); }
        if (p.startsWith("/api/admin/newsletter")) {                              // newsletter : abonnés, rédaction, aperçu, test, envoi
          const q = p.slice("/api/admin/newsletter".length) || "/", id = (x) => +x;
          if (q === "/" && m === "GET") return out(res, 200, { enabled: nl.enabled, from: mail.from || "", counts: nl.counts(), subscribers: nl.subscribers({ q: u.searchParams.get("q") || "", status: u.searchParams.get("status") || "" }), newsletters: nl.list(), per_min: Math.round(60000 / (+process.env.NEWSLETTER_DELAY_MS || Math.round(60000 / (+process.env.NEWSLETTER_PER_MIN || 40)))) });
          if (q === "/export" && m === "GET") { res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="abonnes-tactx.csv"', "cache-control": "no-store", "x-content-type-options": "nosniff" }); return res.end(nl.csv()); }
          if (q === "/subscribers" && m === "POST") { const b = await body(req); return out(res, 200, nl.addMany(b.emails, b.lang)); }
          { const sm = q.match(/^\/subscribers\/(\d+)$/); if (sm && m === "DELETE") return nl.removeSub(id(sm[1])) ? out(res, 200, { ok: true }) : out(res, 404, { error: "Introuvable." }); }
          if (q === "/save" && m === "POST") return out(res, 200, nl.save(await body(req)));
          if (q === "/preview" && m === "POST") { const b = await body(req); return out(res, 200, nl.preview({ subject_fr: str(b.subject_fr, 200), subject_en: str(b.subject_en, 200), body_fr: str(b.body_fr, 60000), body_en: str(b.body_en, 60000), illustration: b.illustration }, b.lang)); }
          { const tm = q.match(/^\/(\d+)\/(test|send|duplicate)$/); if (tm && m === "POST") { const n = nl.get(id(tm[1])); if (!n) return out(res, 404, { error: "Introuvable." });
            if (tm[2] === "test") { const b = await body(req); await nl.test(n, b.to, b.lang); return out(res, 200, { ok: true }); }
            if (tm[2] === "send") return out(res, 200, nl.send(n.id)); return out(res, 200, nl.duplicate(n.id)); } }
          { const nm = q.match(/^\/(\d+)$/); if (nm && m === "GET") { const d = nl.detail(id(nm[1])); return d ? out(res, 200, d) : out(res, 404, { error: "Introuvable." }); } if (nm && m === "DELETE") return nl.del(id(nm[1])) ? out(res, 200, { ok: true }) : out(res, 404, { error: "Introuvable." }); }
          return out(res, 404, { error: "Introuvable." });
        }
        if (p.startsWith("/api/admin/stage")) { if (!stage) return out(res, 404, { error: "Introuvable." });   // veille de stages : offres, sources, réglages, lancement, e-mail
          const r = await stage.api(m, p.slice("/api/admin/stage".length) || "/", u, () => body(req));
          if (r[2] && r[2].csv != null) { res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="offres-stage.csv"', "cache-control": "no-store", "x-content-type-options": "nosniff" }); return res.end(r[2].csv); }
          return out(res, r[0], r[1]); }
        if (p === "/api/admin/notes" && m === "GET") return out(res, 200, db.prepare(`SELECT ${SEL} FROM notes ORDER BY pinned DESC, date DESC, id DESC`).all().map(rowOut));
        if (p === "/api/admin/notes" && m === "POST") { const n = clean(await body(req)), now = new Date().toISOString();
          const r = db.prepare("INSERT INTO notes(version,category,date,title_fr,title_en,body_fr,body_en,published,pinned,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)").run(n.version, n.category, n.date, n.title_fr, n.title_en, n.body_fr, n.body_en, n.published, n.pinned, now, now);
          return out(res, 201, rowOut(db.prepare(`SELECT ${SEL} FROM notes WHERE id=?`).get(Number(r.lastInsertRowid)))); }
        const mm = p.match(/^\/api\/admin\/notes\/(\d+)$/);
        if (mm && m === "PUT") { const id = +mm[1], n = clean(await body(req)); if (!db.prepare("SELECT 1 FROM notes WHERE id=?").get(id)) return out(res, 404, { error: "Note introuvable." });
          db.prepare("UPDATE notes SET version=?,category=?,date=?,title_fr=?,title_en=?,body_fr=?,body_en=?,published=?,pinned=?,updated_at=? WHERE id=?").run(n.version, n.category, n.date, n.title_fr, n.title_en, n.body_fr, n.body_en, n.published, n.pinned, new Date().toISOString(), id);
          return out(res, 200, rowOut(db.prepare(`SELECT ${SEL} FROM notes WHERE id=?`).get(id))); }
        if (mm && m === "DELETE") { const r = db.prepare("DELETE FROM notes WHERE id=?").run(+mm[1]); return out(res, r.changes ? 200 : 404, r.changes ? { ok: true } : { error: "Note introuvable." }); }
        if (p === "/api/admin/mooc" && m === "GET") return out(res, 200, mooc ? { ...mooc.adminList(), learners: mooc.learnersAdmin() } : { certs: [], stats: {}, learners: [] });
        { const lm = p.match(/^\/api\/admin\/mooc\/learners\/(\d+)(\/reset|\/role)?$/); if (lm && mooc) { if (lm[2] === "/role" && m === "PUT") return mooc.setRole(+lm[1], (await body(req)).role) ? out(res, 200, { ok: true }) : out(res, 404, { error: "Compte introuvable." }); if (lm[2] === "/reset" && m === "POST") { const pw = mooc.resetPw(+lm[1]); return pw ? out(res, 200, { password: pw }) : out(res, 404, { error: "Compte introuvable." }); } if (!lm[2] && m === "DELETE") return mooc.dropLearner(+lm[1]) ? out(res, 200, { ok: true }) : out(res, 404, { error: "Compte introuvable." }); } }
        { const rm = p.match(/^\/api\/admin\/mooc\/([A-Z0-9-]+)\/revoke$/); if (rm && m === "POST" && mooc) { const b = await body(req); return mooc.revoke(rm[1], !!b.revoked) ? out(res, 200, { ok: true }) : out(res, 404, { error: "Attestation introuvable." }); } }
        if (p === "/api/admin/system" && m === "GET") return out(res, 200, sys.stats({ mail: mail.enabled ? { host: mail.host, from: mail.from } : null, ocr_tools: await lib.tools(), max_mb: +process.env.MAX_PDF_MB || 150 }));
        if (p === "/api/admin/system/mail-test" && m === "POST") { const b = await body(req); if (!mail.enabled) return out(res, 503, { error: "Courrier non configuré (SMTP_HOST et PUBLIC_URL)." }); try { await mooc.mailTest(String(b.to || ""), b.lang); return out(res, 200, { ok: true }); } catch (e) { return out(res, 502, { error: "Échec de l'envoi : " + String(e.message).slice(0, 160) }); } }
        if (p === "/api/admin/system/backup" && m === "POST") return out(res, 201, sys.backup());
        { const bm = p.match(/^\/api\/admin\/system\/backup\/([^/]+)$/); if (bm && m === "GET") { const f = sys.path(bm[1]); if (!f || !fs.existsSync(f)) return out(res, 404, { error: "Sauvegarde introuvable." }); res.writeHead(200, { "content-type": "application/octet-stream", "content-disposition": `attachment; filename="${bm[1]}"`, "content-length": fs.statSync(f).size, "cache-control": "no-store", "x-content-type-options": "nosniff" }); return fs.createReadStream(f).pipe(res); } }
        if (p === "/api/admin/library" && m === "GET") return out(res, 200, { docs: lib.list(true).map(lib.adminOut), tools: await lib.tools(), max_mb: +process.env.MAX_PDF_MB || 150 });
        if (p === "/api/admin/library/upload" && m === "POST" && process.env.LOCAL_APP === "1") return out(res, 501, { error: "L'import de PDF n'est pas disponible dans l'application (pas de moteur de lecture/OCR sur le téléphone)." });
      if (p === "/api/admin/library/upload" && m === "POST") { const r = await lib.receive(req, u.searchParams); lib.enqueue(r.id); return out(res, 201, lib.adminOut(lib.row(r.id))); }
        const lm = p.match(/^\/api\/admin\/library\/(\d+)(\/reprocess)?$/);
        if (lm && !lm[2] && m === "PUT") { const r = lib.update(+lm[1], await body(req)); return r ? out(res, 200, lib.adminOut(r)) : out(res, 404, { error: "Document introuvable." }); }
        if (lm && lm[2] && m === "POST") { const r = lib.reprocess(+lm[1], await body(req)); return r ? out(res, 200, lib.adminOut(lib.row(+lm[1]))) : out(res, 404, { error: "Document introuvable." }); }
        if (lm && !lm[2] && m === "DELETE") return lib.remove(+lm[1]) ? out(res, 200, { ok: true }) : out(res, 404, { error: "Document introuvable." });
        const cm = p.match(/^\/api\/admin\/content\/([a-z]+)$/);
        if (cm && m === "PUT") { const k = cm[1]; if (!(k in DEFAULTS)) return out(res, 404, { error: "Section inconnue." }); const b = await body(req), v = b.value;
          if (Array.isArray(v) !== Array.isArray(DEFAULTS[k]) || v === null || typeof v !== "object") return out(res, 400, { error: "Structure invalide : le type (objet ou liste) doit rester le même." });
          const t = JSON.stringify(v); if (t.length > 60000) return out(res, 413, { error: "Contenu trop volumineux." }); set("content:" + k, t); return out(res, 200, { ok: true }); }
        if (cm && m === "DELETE") { if (!(cm[1] in DEFAULTS)) return out(res, 404, { error: "Section inconnue." }); db.prepare("DELETE FROM settings WHERE key=?").run("content:" + cm[1]); return out(res, 200, { ok: true }); }
        if (p === "/api/admin/messages" && m === "GET") return out(res, 200, db.prepare("SELECT id,kind,name,email,message,lang,handled,created_at FROM messages ORDER BY id DESC").all().map((r) => ({ ...r, handled: !!r.handled })));
        const mg = p.match(/^\/api\/admin\/messages\/(\d+)$/);
        if (mg && m === "PUT") { const r = db.prepare("UPDATE messages SET handled=? WHERE id=?").run((await body(req)).handled ? 1 : 0, +mg[1]); return out(res, r.changes ? 200 : 404, r.changes ? { ok: true } : { error: "Message introuvable." }); }
        if (mg && m === "DELETE") { const r = db.prepare("DELETE FROM messages WHERE id=?").run(+mg[1]); return out(res, r.changes ? 200 : 404, r.changes ? { ok: true } : { error: "Message introuvable." }); }
        if (p === "/api/admin/site" && m === "PUT") { const b = await body(req); set("banner_fr", str(b.banner_fr, 300)); set("banner_en", str(b.banner_en, 300)); set("map_version", str(b.version, 24)); return out(res, 200, { ok: true }); }
      }
      return out(res, 404, { error: "Introuvable." });
    } catch (e) { return out(res, e.code >= 400 && e.code < 600 ? e.code : 500, { error: e.code ? e.message : "Erreur interne." }); }
  };
  const server = http.createServer(handler); server.on("close", () => { if (stage) stage.stop(); }); server.db = db; server.library = lib; server.system = sys; server.account = acct; return server;
}
module.exports = { createServer };
if (require.main === module) { process.on("uncaughtException", (e) => console.error("[tactx-mw] erreur non interceptée :", e && e.stack || e)); process.on("unhandledRejection", (e) => console.error("[tactx-mw] promesse rejetée :", e && e.stack || e));
  const port = +process.env.PORT || 3000; createServer().listen(port, "0.0.0.0", () => console.log(`[tactx-mw] API sur le port ${port}`)); }
