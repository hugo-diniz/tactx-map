/* MOOC TACTX Field : cours public (sans les réponses), QCM corrigés côté serveur, examen final tiré au sort, attestations vérifiables. Aucune dépendance. */
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { certPdf } = require("./pdf.js");
const ALPHA = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url"), unb64 = (s) => JSON.parse(Buffer.from(s, "base64url").toString());
const rng = (seed) => { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h += 0x6D2B79F5; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const shuffle = (a, r) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const cleanName = (s) => String(s == null ? "" : s).normalize("NFC").replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 80);

const hashPw = (pw) => { const salt = crypto.randomBytes(16); return salt.toString("hex") + ":" + crypto.scryptSync(pw, salt, 32).toString("hex"); };
const checkPw = (pw, st) => { const [sa, h] = String(st || "").split(":"); if (!sa || !h) return false; const x = crypto.scryptSync(String(pw), Buffer.from(sa, "hex"), 32), y = Buffer.from(h, "hex"); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const DUMMY = hashPw("tactx-dummy-password"), EMAIL = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[^\s@<>"']{2,}$/;
const err = (m, code) => Object.assign(new Error(m), { code });
const json = (s, d) => { try { const o = JSON.parse(s); return o && typeof o === "object" ? o : d; } catch { return d; } };
function loadCourse(file) {
  for (const f of [file, process.env.MOOC_FILE, path.join(__dirname, "mooc.json"), path.join(__dirname, "..", "content", "mooc.json")]) { try { if (f) return JSON.parse(fs.readFileSync(f, "utf8")); } catch { /* suivant */ } }
  return null;
}
/* Traduction : content/mooc.en.json ne contient que les textes (mêmes identifiants, mêmes blocs, mêmes options dans le même ordre) ; les réponses, seuils et tirages restent ceux de mooc.json, donc la correction ne dépend pas de la langue. */
function loadEn(file) {
  const dirs = [file && path.dirname(file), __dirname, path.join(__dirname, "..", "content")].filter(Boolean);
  for (const f of [process.env.MOOC_EN_FILE, ...dirs.map((d) => path.join(d, "mooc.en.json"))]) { try { if (f) return JSON.parse(fs.readFileSync(f, "utf8")); } catch { /* suivant */ } }
  return null;
}
function problems(c, en) {                                   // écarts de structure entre le cours français et sa traduction
  const out = [], M = new Map((en.modules || []).map((m) => [m.id, m]));
  for (const k of ["title", "intro", "disclaimer"]) if (!en[k]) out.push("meta." + k);
  if (!Array.isArray(en.tracks) || en.tracks.length !== c.tracks.length) out.push("tracks"); if (!Array.isArray(en.glossary) || en.glossary.length !== c.glossary.length) out.push("glossary : " + (en.glossary || []).length + " termes pour " + c.glossary.length);
  for (const m of c.modules) {
    const e = M.get(m.id); if (!e) { out.push(m.id + " : module absent"); continue; }
    for (const k of ["title", "summary"]) if (!e[k]) out.push(m.id + "." + k);
    if (!Array.isArray(e.objectives) || e.objectives.length !== m.objectives.length) out.push(m.id + " : objectifs");
    if (!Array.isArray(e.lessons) || e.lessons.length !== m.lessons.length) { out.push(m.id + " : nombre de leçons"); continue; }
    m.lessons.forEach((l, i) => { const x = e.lessons[i]; if (!x.title) out.push(`${m.id}.${i} : titre`); if (!Array.isArray(x.blocks) || x.blocks.length !== l.blocks.length) return out.push(`${m.id}.${i} : nombre de blocs`);
      l.blocks.forEach((b, k) => { const y = x.blocks[k]; if (y.t !== b.t) out.push(`${m.id}.${i}.${k} : type ${b.t}/${y.t}`); else if (Array.isArray(b.x) && (!Array.isArray(y.x) || y.x.length !== b.x.length)) out.push(`${m.id}.${i}.${k} : éléments`); else if (!y.x) out.push(`${m.id}.${i}.${k} : vide`); }); });
    const QM = new Map((e.quiz || []).map((q) => [q.id, q]));
    for (const q of m.quiz) { const y = QM.get(q.id); if (!y) out.push(q.id + " : question absente"); else if (!y.q || !y.why || !Array.isArray(y.o) || y.o.length !== q.o.length || y.o.some((o) => !o)) out.push(q.id + " : options/texte"); }
  }
  return out;
}
function localize(c, en) {
  const M = new Map(en.modules.map((m) => [m.id, m]));
  return { ...c, lang: "en", title: en.title, intro: en.intro, disclaimer: en.disclaimer, tracks: c.tracks.map((t, i) => ({ ...t, ...en.tracks[i] })), glossary: en.glossary,
    modules: c.modules.map((m) => { const e = M.get(m.id), QM = new Map(e.quiz.map((q) => [q.id, q])); return { ...m, title: e.title, summary: e.summary, objectives: e.objectives, lessons: m.lessons.map((l, i) => ({ ...l, title: e.lessons[i].title, blocks: e.lessons[i].blocks.map((b, k) => (b.t === "ex" ? l.blocks[k] : b)) })), quiz: m.quiz.map((q) => { const y = QM.get(q.id); return { ...q, q: y.q, o: y.o, why: y.why }; }) }; }) };
}
/* version publique : mêmes modules et leçons, questions de module sans réponses ni explications, banque d'examen retirée */
function publicCourse(c) {
  return { ...c, bank: c.modules.reduce((n, m) => n + m.quiz.length, 0), modules: c.modules.map((m) => ({ ...m, quiz: m.quiz.filter((q) => !q.exam).map((q) => ({ id: q.id, q: q.q, o: q.o, multi: q.a.length > 1 })) })) };
}

function createMooc({ db, sign, log = console.log, file, mail = { enabled: false } }) {
  const course = loadCourse(file); if (!course) { log("[tactx-mw] MOOC : contenu introuvable"); return null; }
  const E = course.exam, mods = new Map(course.modules.map((m) => [m.id, m])), Q = new Map();
  for (const m of course.modules) for (const q of m.quiz) Q.set(q.id, { ...q, module: m.id, track: m.track });
  const pub = publicCourse(course), pubJson = JSON.stringify(pub);
  /* anglais : disponible seulement si la traduction est complète et cohérente ; sinon le site reste en français et le journal l'indique */
  let courseEn = null, pubEnJson = null; const QEn = new Map(), modsEn = new Map();
  { const en = loadEn(file); if (en) { const pr = problems(course, en); if (pr.length) log("[tactx-mw] MOOC : traduction anglaise ignorée (" + pr.slice(0, 4).join(" ; ") + (pr.length > 4 ? " …" : "") + ")"); else { courseEn = localize(course, en); pubEnJson = JSON.stringify(publicCourse(courseEn)); for (const m of courseEn.modules) { modsEn.set(m.id, m); for (const q of m.quiz) QEn.set(q.id, q); } } } }
  const isEn = (lang) => lang === "en" && !!courseEn;
  const rate = new Map(); const limited = (k, max, win) => { const t = Date.now(), l = (rate.get(k) || []).filter((x) => t - x < win); l.push(t); rate.set(k, l); if (rate.size > 5000) for (const [kk, v] of rate) if (!v.some((x) => t - x < win)) rate.delete(kk); return l.length > max; };
  const mark = (q, given) => { const g = [...new Set((Array.isArray(given) ? given : []).map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n < q.o.length))].sort((a, b) => a - b); return same(g, q.a); };

  function quiz(mid, answers, learner, lang) {
    const m = mods.get(mid); if (!m) return null; const items = m.quiz.filter((q) => !q.exam).map((q) => { const ok = mark(q, (answers || {})[q.id]); return { id: q.id, ok, correct: q.a, why: isEn(lang) ? QEn.get(q.id).why : q.why }; });
    const n = items.length, k = items.filter((i) => i.ok).length, pct = n ? k / n : 0;
    if (learner) recordQuiz(learner, mid, pct, pct >= E.module_pass);
    return { module: mid, score: k, total: n, pct, pass: pct >= E.module_pass, items };
  }


  /* ---------- comptes apprenants (e-mail + mot de passe ; progression enregistrée côté serveur) ---------- */
  const SESSION_D = 30, lessonIds = new Set(course.modules.flatMap((m) => m.lessons.map((l) => l.id)));
  const lrow = (id) => db.prepare("SELECT * FROM learners WHERE id=?").get(+id);
  function register(b, ip) {
    if (limited("r" + ip, 6, 3600e3)) throw err("Trop de créations de compte depuis cette adresse. Réessayez plus tard.", 429);
    const email = String(b.email || "").trim().toLowerCase().slice(0, 254), name = cleanName(b.name), pw = String(b.password || "");
    if (!EMAIL.test(email)) throw err("Adresse e-mail invalide.", 400); if (name.length < 2) throw err("Indiquez votre nom complet (il sera imprimé sur l'attestation).", 400);
    if (pw.length < 10 || pw.length > 200) throw err("Le mot de passe doit faire au moins 10 caractères.", 400); if (pw.toLowerCase() === email) throw err("Le mot de passe ne doit pas être votre adresse e-mail.", 400);
    const first = process.env.LOCAL_APP === "1" && !db.prepare("SELECT COUNT(*) n FROM learners WHERE role='admin'").get().n;   // application Android : le premier compte (le propriétaire du téléphone) est administrateur
    try { return +db.prepare("INSERT INTO learners(email,name,pw,role,created_at,last_login) VALUES(?,?,?,?,?,?)").run(email, name, hashPw(pw), first ? "admin" : "user", new Date().toISOString(), new Date().toISOString()).lastInsertRowid; } catch { throw err("Un compte existe déjà avec cette adresse e-mail.", 409); }
  }
  function login(b, ip) {
    const email = String(b.email || "").trim().toLowerCase().slice(0, 254), key = "l" + ip + "|" + email;
    if ((rate.get(key) || []).filter((t) => Date.now() - t < 600e3).length >= 8) throw err("Trop d'essais. Réessayez dans quelques minutes.", 429);
    const r = db.prepare("SELECT * FROM learners WHERE email=?").get(email), ok = checkPw(b.password, r ? r.pw : DUMMY);
    if (!r || !ok) { limited(key, 99, 600e3); throw err("E-mail ou mot de passe incorrect.", 401); }
    rate.delete(key); db.prepare("UPDATE learners SET last_login=? WHERE id=?").run(new Date().toISOString(), r.id); return r;
  }
  /* ---- e-mail : confirmation d'adresse et réinitialisation du mot de passe (jetons signés sans état) ----
     Le jeton lie l'identifiant, une empreinte (e-mail pour la confirmation, mot de passe actuel pour la réinitialisation) et une échéance :
     changer d'adresse ou de mot de passe invalide donc les liens en cours, et un lien de réinitialisation ne sert qu'une fois. */
  const fp = (k, r) => crypto.createHash("sha256").update(k === "v" ? r.email : r.pw).digest("hex").slice(0, 12), TTL = { v: 72, r: 1 };
  const mtoken = (k, r) => { const p = `${k}.${r.id}.${fp(k, r)}.${Date.now() + TTL[k] * 36e5}`; return p + "." + sign("M" + p); };
  function mcheck(k, t) {
    const a = String(t || "").split("."); if (a.length !== 5 || a[0] !== k) return null; const p = a.slice(0, 4).join("."), m = sign("M" + p);
    if (a[4].length !== m.length || !crypto.timingSafeEqual(Buffer.from(a[4]), Buffer.from(m)) || +a[3] < Date.now()) return null;
    const r = lrow(a[1]); return r && a[2] === fp(k, r) ? r : null;
  }
  const M = {
    fr: { v: ["Confirmez votre adresse e-mail — TACTX MW", (n, u) => `Bonjour ${n},\n\nPour confirmer votre adresse e-mail, ouvrez ce lien (valable 3 jours) :\n${u}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message.\n\nTACTX MW`],
      r: ["Réinitialisation de votre mot de passe — TACTX MW", (n, u) => `Bonjour ${n},\n\nPour choisir un nouveau mot de passe, ouvrez ce lien (valable 1 heure, utilisable une seule fois) :\n${u}\n\nSi vous n'avez rien demandé, ignorez ce message : votre mot de passe actuel reste valable.\n\nTACTX MW`], t: ["Test d'envoi — TACTX MW", () => "Ce message confirme que l'envoi d'e-mails de TACTX MW fonctionne.\n\nTACTX MW"] },
    en: { v: ["Confirm your e-mail address — TACTX MW", (n, u) => `Hello ${n},\n\nTo confirm your e-mail address, open this link (valid for 3 days):\n${u}\n\nIf you did not ask for this, ignore this message.\n\nTACTX MW`],
      r: ["Reset your password — TACTX MW", (n, u) => `Hello ${n},\n\nTo choose a new password, open this link (valid for 1 hour, single use):\n${u}\n\nIf you did not ask for this, ignore this message: your current password stays valid.\n\nTACTX MW`], t: ["Mail test — TACTX MW", () => "This message confirms that TACTX MW can send e-mail.\n\nTACTX MW"] },
  };
  const link = (base, k, r) => `${String(base).replace(/\/$/, "")}/mooc/#/${k === "v" ? "verifier" : "reinit"}/${mtoken(k, r)}`;
  const mailTo = (k, r, base, lang) => { const m = (M[lang] || M.fr)[k]; return mail.trySend({ to: r.email, subject: m[0], text: m[1](r.name, link(base, k, r)) }); };
  const mailTest = (to, lang) => { const m = (M[lang] || M.fr).t; return mail.send({ to, subject: m[0], text: m[1]() }); };
  function sendVerify(r, base, lang) {
    if (!mail.enabled) throw err("L'envoi d'e-mails n'est pas configuré sur ce serveur.", 503); if (r.verified) return false;
    if (limited("mv" + r.id, 3, 3600e3)) throw err("Trop de demandes. Réessayez dans une heure.", 429); mailTo("v", r, base, lang); return true;
  }
  function confirmEmail(t) { const r = mcheck("v", t); if (!r) throw err("Lien invalide ou expiré. Demandez un nouveau lien depuis votre compte.", 400); db.prepare("UPDATE learners SET verified=1 WHERE id=?").run(r.id); return lrow(r.id); }
  function forgot(b, ip, base, lang) {
    if (!mail.enabled) throw err("La réinitialisation par e-mail n'est pas configurée : contactez l'administrateur du site.", 503);
    if (limited("mf" + ip, 8, 3600e3)) throw err("Trop de demandes. Réessayez plus tard.", 429);
    const email = String(b.email || "").trim().toLowerCase().slice(0, 254), r = EMAIL.test(email) && db.prepare("SELECT * FROM learners WHERE email=?").get(email);
    if (r && !limited("me" + r.id, 3, 3600e3)) mailTo("r", r, base, lang);                     // réponse identique que le compte existe ou non (pas d'énumération)
    return true;
  }
  function resetWithToken(b) {
    const pw = String(b.password || ""), r = mcheck("r", b.token); if (!r) throw err("Lien invalide, expiré ou déjà utilisé. Refaites une demande.", 400);
    if (pw.length < 10 || pw.length > 200) throw err("Le mot de passe doit faire au moins 10 caractères.", 400); if (pw.toLowerCase() === r.email) throw err("Le mot de passe ne doit pas être votre adresse e-mail.", 400);
    db.prepare("UPDATE learners SET pw=?, sv=sv+1, verified=1 WHERE id=?").run(hashPw(pw), r.id); return lrow(r.id);                       // lire la boîte e-mail prouve aussi l'adresse
  }
  const needVerified = () => mail.enabled && !/^(0|false|no)$/i.test(process.env.MAIL_REQUIRE_VERIFIED || "");
  const ltoken = (r) => { const exp = Date.now() + SESSION_D * 864e5, p = `${r.id}.${r.sv}.${exp}`; return p + "." + sign("L" + p); };
  function fromToken(t) {
    const a = String(t || "").split("."); if (a.length !== 4) return null; const p = a.slice(0, 3).join("."), m = sign("L" + p);
    if (a[3].length !== m.length || !crypto.timingSafeEqual(Buffer.from(a[3]), Buffer.from(m)) || +a[2] < Date.now()) return null;
    const r = lrow(a[0]); return r && r.sv === +a[1] ? r : null;
  }
  const modState = (r) => { const q = json(r.quiz, {}); return course.modules.map((m) => ({ id: m.id, pass: !!(q[m.id] && q[m.id].pass), best: (q[m.id] && q[m.id].best) || 0 })); };
  function me(r) {
    const st = modState(r), miss = st.filter((m) => !m.pass).map((m) => m.id);
    return { name: r.name, email: r.email, admin: r.role === "admin", verified: !!r.verified, mail: !!mail.enabled, need_verified: needVerified(), created: r.created_at.slice(0, 10), progress: { read: json(r.read, {}), quiz: json(r.quiz, {}) }, eligible: !miss.length, missing: miss,
      certs: db.prepare("SELECT id,pct,mention,created_at,revoked FROM mooc_certs WHERE learner_id=? ORDER BY created_at DESC").all(r.id).map((c) => ({ id: c.id, pct: c.pct, mention: !!c.mention, date: c.created_at.slice(0, 10), revoked: !!c.revoked })) };
  }
  function saveRead(r, map) {
    const cur = json(r.read, {}); for (const [id, v] of Object.entries(map && typeof map === "object" ? map : {})) { if (!lessonIds.has(id)) continue; if (v) cur[id] = 1; else delete cur[id]; }
    db.prepare("UPDATE learners SET read=? WHERE id=?").run(JSON.stringify(cur), r.id); return cur;
  }
  function recordQuiz(r, mid, pct, pass) { const q = json(r.quiz, {}), p = q[mid] || {}; q[mid] = { best: Math.max(p.best || 0, pct), pass: !!(p.pass || pass) }; db.prepare("UPDATE learners SET quiz=? WHERE id=?").run(JSON.stringify(q), r.id); }
  function setProfile(r, b) { const name = cleanName(b.name); if (name.length < 2) throw err("Nom invalide.", 400); db.prepare("UPDATE learners SET name=? WHERE id=?").run(name, r.id); }
  function setPassword(r, b) { if (!checkPw(b.current, r.pw)) throw err("Mot de passe actuel incorrect.", 403); const n = String(b.next || ""); if (n.length < 10 || n.length > 200) throw err("Le nouveau mot de passe doit faire au moins 10 caractères.", 400); db.prepare("UPDATE learners SET pw=?, sv=sv+1 WHERE id=?").run(hashPw(n), r.id); return lrow(r.id); }
  const admins = () => db.prepare("SELECT COUNT(*) n FROM learners WHERE role='admin'").get().n;
  function removeAccount(r, b, force) { if (r.role === "admin" && admins() < 2) throw err("Dernier compte administrateur : nommez-en un autre avant de le supprimer.", 409); if (!force && !checkPw(b.password, r.pw)) throw err("Mot de passe incorrect.", 403); if (b.with_certs) db.prepare("DELETE FROM mooc_certs WHERE learner_id=?").run(r.id); else db.prepare("UPDATE mooc_certs SET learner_id=NULL WHERE learner_id=?").run(r.id); db.prepare("UPDATE mooc_attempts SET learner_id=NULL WHERE learner_id=?").run(r.id); db.prepare("DELETE FROM learners WHERE id=?").run(r.id); }
  const learnersAdmin = () => db.prepare("SELECT id,email,name,role,quiz,created_at,last_login,(SELECT COUNT(*) FROM mooc_certs c WHERE c.learner_id=learners.id AND c.revoked=0) certs FROM learners ORDER BY id DESC LIMIT 500").all().map((r) => ({ id: r.id, email: r.email, name: r.name, created: r.created_at.slice(0, 10), last: (r.last_login || "").slice(0, 10), modules: modState(r).filter((m) => m.pass).length, certs: r.certs, role: r.role }));
  function resetPw(id) { const r = lrow(id); if (!r) return null; const pw = crypto.randomBytes(9).toString("base64url"); db.prepare("UPDATE learners SET pw=?, sv=sv+1 WHERE id=?").run(hashPw(pw), r.id); return pw; }
  /* Le compte administrateur est un compte comme les autres, avec le rôle « admin » : créé ou promu au démarrage d'après ADMIN_EMAIL (et ADMIN_PASSWORD s'il est défini) ; un admin peut en nommer d'autres. */
  function ensureAdmin(email, pw, log = () => {}) {
    email = String(email || "").trim().toLowerCase(); if (!EMAIL.test(email)) { log("[tactx-mw] ADMIN_EMAIL invalide : " + email); return null; }
    let r = db.prepare("SELECT * FROM learners WHERE email=?").get(email), made = null;
    if (!r) { made = pw || crypto.randomBytes(9).toString("base64url"); const now = new Date().toISOString(); db.prepare("INSERT INTO learners(email,name,pw,role,verified,created_at) VALUES(?,?,?,?,1,?)").run(email, "Administrateur", hashPw(made), "admin", now); if (!pw) log(`[tactx-mw] Compte administrateur créé : ${email} / mot de passe initial ${made}  (changez-le dans « Mon compte », ou définissez ADMIN_PASSWORD)`); return lrow(db.prepare("SELECT id FROM learners WHERE email=?").get(email).id); }
    db.prepare("UPDATE learners SET role='admin' WHERE id=?").run(r.id); if (pw && !checkPw(pw, r.pw)) db.prepare("UPDATE learners SET pw=?, sv=sv+1 WHERE id=?").run(hashPw(pw), r.id);
    return lrow(r.id);
  }
  function setRole(id, role, by) {
    const r = lrow(id); if (!r) return false; if (!["user", "admin"].includes(role)) throw err("Rôle invalide.", 400);
    if (r.role === "admin" && role !== "admin" && admins() < 2) throw err("Il doit rester au moins un administrateur.", 409);
    db.prepare("UPDATE learners SET role=? WHERE id=?").run(role, r.id); return true;
  }
  const dropLearner = (id) => { const r = lrow(id); if (!r) return false; removeAccount(r, { password: null, with_certs: false }, true); return true; };
  function certPdfFor(id, origin) { const v = verify(id, "pdf"), r = v.valid && db.prepare("SELECT * FROM mooc_certs WHERE id=?").get(v.id); if (!r) return null; return certPdf({ name: v.name, id: v.id, date: v.date, pct: v.pct, carte: v.carte, survie: v.survie, mention: v.mention, version: v.version, verifyUrl: `${origin}/mooc/#/attestation/${v.id}` }); }

  /* examen : N questions par parcours, réparties entre les modules, options mélangées par tentative */
  const perm = (seed, q) => shuffle(q.o.map((_, i) => i), rng(seed + "|" + q.id));
  function pick(track, n, r) {
    const byMod = course.modules.filter((m) => m.track === track).map((m) => shuffle(m.quiz.map((q) => q.id), r)), out = [];
    for (let i = 0; out.length < n && byMod.some((a) => a.length); i++) { const a = byMod[i % byMod.length]; if (a.length) out.push(a.shift()); }
    return out;
  }
  function start(learner, ip, lang) {
    if (!learner) throw err("Connectez-vous à votre compte pour passer l'examen.", 401);
    if (limited("s" + ip, 12, 3600e3)) throw err("Trop de tentatives d'examen. Réessayez plus tard.", 429);
    if (needVerified() && !learner.verified) throw err("Confirmez d'abord votre adresse e-mail (lien envoyé à " + learner.email + ") pour passer l'examen.", 403);
    const st = modState(learner), miss = st.filter((m) => !m.pass);
    if (miss.length) throw err(`Validez d'abord les QCM de tous les modules (${miss.length} restant${miss.length > 1 ? "s" : ""} : ${miss.map((m) => m.id.toUpperCase()).join(", ")}).`, 403);
    if (db.prepare("SELECT COUNT(*) n FROM mooc_attempts WHERE learner_id=? AND finished_at>?").get(learner.id, new Date(Date.now() - 864e5).toISOString()).n >= 3) throw err("Trois examens ont déjà été remis ces dernières 24 heures. Révisez et revenez demain.", 429);
    const nm = learner.name;
    const seed = crypto.randomBytes(8).toString("hex"), r = rng(seed + "pick"), ids = shuffle([...pick("carte", E.per_track, r), ...pick("survie", E.per_track, r)], r);
    const payload = { n: crypto.randomBytes(9).toString("base64url"), s: seed, q: ids, nm, lid: learner.id, iat: Date.now() }, token = b64(payload) + "." + sign("x" + b64(payload));
    const questions = ids.map((id) => { const q = Q.get(id), p = perm(seed, q); const t = isEn(lang) ? QEn.get(id) : q; return { id, track: q.track, module: q.module, q: t.q, o: p.map((i) => t.o[i]), multi: q.a.length > 1 }; });
    return { token, name: nm, minutes: E.minutes, count: questions.length, pass: E.pass, questions };
  }
  const idOf = () => { const b = crypto.randomBytes(12); let s = ""; for (const x of b) s += ALPHA[x % ALPHA.length]; return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}`; };
  function submit(token, answers, ip, lang) {
    if (limited("f" + ip, 30, 3600e3)) throw Object.assign(new Error("Trop de requêtes."), { code: 429 });
    const [p, m] = String(token || "").split("."); if (!p || !m || m.length !== sign("x" + p).length || !crypto.timingSafeEqual(Buffer.from(m), Buffer.from(sign("x" + p)))) throw Object.assign(new Error("Examen invalide."), { code: 400 });
    let pl; try { pl = unb64(p); } catch { throw Object.assign(new Error("Examen invalide."), { code: 400 }); }
    if (Date.now() - pl.iat > (E.minutes + 5) * 60e3) throw Object.assign(new Error("Le temps imparti est écoulé : relancez un examen."), { code: 410 });
    const now = new Date().toISOString();
    try { db.prepare("INSERT INTO mooc_attempts(id,created_at,learner_id) VALUES(?,?,?)").run(pl.n, new Date(pl.iat).toISOString(), pl.lid || null); } catch { throw Object.assign(new Error("Cet examen a déjà été remis."), { code: 409 }); }
    const per = { carte: [0, 0], survie: [0, 0] }, byMod = new Map();
    for (const id of pl.q) {
      const q = Q.get(id); if (!q) continue; const pm = perm(pl.s, q), given = ((answers || {})[id] || []).map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n < pm.length).map((i) => pm[i]);
      const ok = mark(q, given); per[q.track][1]++; if (ok) per[q.track][0]++; const b = byMod.get(q.module) || [0, 0]; b[1]++; if (ok) b[0]++; byMod.set(q.module, b);
    }
    const tot = per.carte[1] + per.survie[1], got = per.carte[0] + per.survie[0], pct = tot ? got / tot : 0, pc = per.carte[1] ? per.carte[0] / per.carte[1] : 0, ps = per.survie[1] ? per.survie[0] / per.survie[1] : 0;
    const pass = pct >= E.pass && pc >= E.pass_track && ps >= E.pass_track, mention = pass && pct >= E.mention;
    const review = [...byMod.entries()].map(([id, [k, n]]) => ({ id, title: (isEn(lang) ? modsEn : mods).get(id).title, score: k, total: n })).sort((a, b) => a.score / a.total - b.score / b.total);
    let cert = null;
    if (pass) { for (let i = 0; i < 5 && !cert; i++) { const id = idOf(); try { db.prepare("INSERT INTO mooc_certs(id,name,pct,carte,survie,mention,course_version,created_at,learner_id) VALUES(?,?,?,?,?,?,?,?,?)").run(id, pl.nm, pct, pc, ps, mention ? 1 : 0, course.version, now, pl.lid || null); cert = id; } catch { /* collision : nouvel essai */ } } }
    db.prepare("UPDATE mooc_attempts SET finished_at=?,pct=?,passed=?,cert=? WHERE id=?").run(now, pct, pass ? 1 : 0, cert, pl.n);
    return { pass, mention, pct, carte: pc, survie: ps, got, total: tot, need: E.pass, need_track: E.pass_track, cert, name: pl.nm, review };
  }
  const norm = (id) => String(id || "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^TXF/, "");
  function verify(id, ip) {
    if (limited("v" + ip, 60, 3600e3)) throw Object.assign(new Error("Trop de requêtes."), { code: 429 });
    const n = norm(id), key = n.length === 12 ? `${n.slice(0, 4)}-${n.slice(4, 8)}-${n.slice(8)}` : "", r = key && db.prepare("SELECT * FROM mooc_certs WHERE id=?").get(key);
    if (!r) return { valid: false };
    return { valid: !r.revoked, revoked: !!r.revoked, id: r.id, name: r.name, pct: r.pct, carte: r.carte, survie: r.survie, mention: !!r.mention, version: r.course_version, date: r.created_at.slice(0, 10), title: course.title };
  }
  const adminList = () => ({ certs: db.prepare("SELECT id,name,pct,carte,survie,mention,course_version,created_at,revoked FROM mooc_certs ORDER BY created_at DESC LIMIT 500").all().map((r) => ({ ...r, revoked: !!r.revoked, mention: !!r.mention })), stats: { attempts: db.prepare("SELECT COUNT(*) n FROM mooc_attempts WHERE finished_at IS NOT NULL").get().n, passed: db.prepare("SELECT COUNT(*) n FROM mooc_attempts WHERE passed=1").get().n, certs: db.prepare("SELECT COUNT(*) n FROM mooc_certs WHERE revoked=0").get().n, avg: db.prepare("SELECT AVG(pct) a FROM mooc_attempts WHERE finished_at IS NOT NULL").get().a || 0 } });
  const revoke = (id, v) => db.prepare("UPDATE mooc_certs SET revoked=? WHERE id=?").run(v ? 1 : 0, String(id)).changes > 0;
  return { pubEnJson: () => pubEnJson, hasEn: () => !!courseEn, ensureAdmin, setRole, sendVerify, confirmEmail, forgot, resetWithToken, mailTest, mailTo, mailEnabled: () => !!mail.enabled, course, pub, pubJson, quiz, start, submit, verify, adminList, revoke, questions: Q, register, login, ltoken, fromToken, me, saveRead, setProfile, setPassword, removeAccount, learnersAdmin, resetPw, dropLearner, certPdfFor };
}
module.exports = { loadEn, localize, problems, createMooc, publicCourse, loadCourse };
