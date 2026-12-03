/* MOOC : cours public sans réponses, correction côté serveur, examen tiré au sort, attestation vérifiable. */
const assert = require("assert"), fs = require("fs"), os = require("os"), path = require("path");
const { createServer } = require("../api/server.js"), { publicCourse } = require("../api/mooc.js");
const src = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "content", "mooc.json"), "utf8"));
(async () => {
  // contenu : cohérence
  const ids = new Set(); let nq = 0;
  for (const m of src.modules) { assert(m.lessons.length >= 3 && m.objectives.length >= 2, m.id); assert(m.quiz.filter((q) => !q.exam).length >= 5, m.id + " : au moins 5 questions de module"); for (const q of m.quiz) { assert(!ids.has(q.id), "id unique " + q.id); ids.add(q.id); nq++; assert(q.o.length >= 3 && new Set(q.o).size === q.o.length && q.a.length >= 1 && q.a.every((i) => i >= 0 && i < q.o.length) && q.why, q.id); } }
  for (const t of ["carte", "survie"]) assert(src.modules.filter((m) => m.track === t).reduce((n, m) => n + m.quiz.length, 0) >= src.exam.per_track * 2, "banque assez grande : " + t);
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(__dirname, "..", "site", "mooc", "course.json"), "utf8")), JSON.parse(JSON.stringify(publicCourse(src))), "site/mooc/course.json à jour (npm run mooc:build)");
  assert(!/"why"|"a":\[/.test(JSON.stringify(publicCourse(src))), "aucune réponse dans la version publique");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mooc-")), srv = createServer({ file: path.join(dir, "t.db"), adminPassword: "admin-password-123", log() {}, ocr: false });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const J = (m, p, b, c) => fetch(base + p, { method: m, headers: { "content-type": "application/json", ...(c ? { cookie: c } : {}) }, body: b ? JSON.stringify(b) : undefined }).then(async (r) => ({ r, j: await r.json() }));
  const course = (await J("GET", "/api/mooc/course")).j; assert.strictEqual(course.modules.length, 14); assert(course.modules.every((m) => m.quiz.every((q) => q.id && q.o && !("a" in q) && !("why" in q))));
  // QCM de module
  const m1 = src.modules[0], right = {}; m1.quiz.filter((q) => !q.exam).forEach((q) => (right[q.id] = q.a));
  let x = await J("POST", "/api/mooc/quiz/" + m1.id, { answers: right }); assert.strictEqual(x.r.status, 200); assert(x.j.pass && x.j.pct === 1 && x.j.items.every((i) => i.ok && i.why));
  x = await J("POST", "/api/mooc/quiz/" + m1.id, { answers: {} }); assert(!x.j.pass && x.j.score === 0);
  assert.strictEqual((await J("POST", "/api/mooc/quiz/zzz", { answers: {} })).r.status, 404);
  // comptes : inscription, validation, session, progression côté serveur
  const bad = await J("POST", "/api/mooc/register", { email: "pas-un-mail", name: "Alice", password: "unmotdepasselong" }); assert.strictEqual(bad.r.status, 400);
  assert.strictEqual((await J("POST", "/api/mooc/register", { email: "a@b.fr", name: "Alice", password: "court" })).r.status, 400, "mot de passe trop court");
  let reg = await J("POST", "/api/mooc/register", { email: "Alice@Example.org", name: "  Alice   Martin <b> ", password: "un-mot-de-passe-solide" }); assert.strictEqual(reg.r.status, 201); assert.strictEqual(reg.j.name, "Alice Martin b"); assert(/HttpOnly/.test(reg.r.headers.get("set-cookie")) && /SameSite=Strict/.test(reg.r.headers.get("set-cookie")));
  const lc = reg.r.headers.get("set-cookie").split(";")[0];
  assert.strictEqual((await J("POST", "/api/mooc/register", { email: "alice@example.org", name: "Autre", password: "un-mot-de-passe-solide" })).r.status, 409, "e-mail déjà pris");
  assert.strictEqual((await J("GET", "/api/mooc/me")).r.status, 401); x = await J("GET", "/api/mooc/me", null, lc); assert(x.j.email === "alice@example.org" && !x.j.eligible && x.j.missing.length === 14);
  assert.strictEqual((await fetch(base + "/api/mooc/register", { method: "POST", headers: { "content-type": "text/plain" }, body: "{}" })).status, 415, "JSON exigé");
  assert.strictEqual((await J("POST", "/api/mooc/login", { email: "alice@example.org", password: "mauvais-mot-de-passe" })).r.status, 401);
  x = await J("PUT", "/api/mooc/progress", { read: { "a1-1": 1, "zz-9": 1, "a1-2": 1 } }, lc); assert.deepStrictEqual(Object.keys(x.j.progress.read).sort(), ["a1-1", "a1-2"], "leçons inconnues ignorées"); x = await J("PUT", "/api/mooc/progress", { read: { "a1-2": 0 } }, lc); assert.deepStrictEqual(Object.keys(x.j.progress.read), ["a1-1"]);
  // examen : compte requis, tous les QCM validés (côté serveur)
  assert.strictEqual((await J("POST", "/api/mooc/exam/start", {})).r.status, 401, "examen réservé aux comptes");
  x = await J("POST", "/api/mooc/exam/start", {}, lc); assert.strictEqual(x.r.status, 403, "QCM non validés"); assert(/QCM/.test(x.j.error));
  for (const m of src.modules) { const a = {}; m.quiz.filter((q) => !q.exam).forEach((q) => (a[q.id] = q.a)); await J("POST", "/api/mooc/quiz/" + m.id, { answers: a }, lc); }
  x = await J("GET", "/api/mooc/me", null, lc); assert(x.j.eligible && x.j.missing.length === 0 && x.j.progress.quiz.a1.pass, "progression des QCM enregistrée par le serveur");
  // un QCM raté ne retire pas une réussite
  await J("POST", "/api/mooc/quiz/a1", { answers: {} }, lc); x = await J("GET", "/api/mooc/me", null, lc); assert(x.j.progress.quiz.a1.pass && x.j.progress.quiz.a1.best === 1);
  const answerAll = (ex, wrong) => { const a = {}; for (const q of ex.questions) { const o = src.modules.flatMap((m) => m.quiz).find((z) => z.id === q.id); const good = o.a.map((i) => q.o.indexOf(o.o[i])); assert(good.every((i) => i >= 0), "options retrouvées"); if (wrong) a[q.id] = [[0, 1, 2, 3].find((i) => !good.includes(i))]; else a[q.id] = good; } return a; };
  const ex = (await J("POST", "/api/mooc/exam/start", {}, lc)).j; assert.strictEqual(ex.name, "Alice Martin b"); assert.strictEqual(ex.questions.length, 60);
  assert.strictEqual(ex.questions.filter((q) => q.track === "carte").length, 30); assert.strictEqual(ex.questions.filter((q) => q.track === "survie").length, 30); assert(!JSON.stringify(ex).includes('"why"'));
  const ex2 = (await J("POST", "/api/mooc/exam/start", {}, lc)).j; assert.notDeepStrictEqual(ex.questions.map((q) => q.id), ex2.questions.map((q) => q.id), "tirages différents");
  // jeton falsifié, réponses fausses puis bonnes
  assert.strictEqual((await J("POST", "/api/mooc/exam/submit", { token: ex.token.slice(0, -2) + "xx", answers: {} })).r.status, 400);
  x = await J("POST", "/api/mooc/exam/submit", { token: ex2.token, answers: answerAll(ex2, true) }); assert(!x.j.pass && !x.j.cert && x.j.review.length > 0 && x.j.pct < 0.3, "échec, pas d'attestation");
  assert.strictEqual((await J("POST", "/api/mooc/exam/submit", { token: ex2.token, answers: {} })).r.status, 409, "jeton à usage unique");
  x = await J("POST", "/api/mooc/exam/submit", { token: ex.token, answers: answerAll(ex, false) }); assert(x.j.pass && x.j.mention && x.j.pct === 1 && /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(x.j.cert), "réussite parfaite : attestation avec mention"); const id = x.j.cert;
  // réussite seulement si chaque parcours atteint 70 % : carte parfaite, survie à 0
  const ex3 = (await J("POST", "/api/mooc/exam/start", {}, lc)).j, a3 = answerAll(ex3, false); ex3.questions.filter((q) => q.track === "survie").forEach((q) => { a3[q.id] = []; }); x = await J("POST", "/api/mooc/exam/submit", { token: ex3.token, answers: a3 }); assert(x.j.pct === 0.5 && !x.j.pass, "seuil par parcours");
  assert.strictEqual((await J("POST", "/api/mooc/exam/start", {}, lc)).r.status, 429, "trois examens remis par 24 h au maximum");
  // vérification publique
  x = await J("GET", "/api/mooc/verify/" + id.toLowerCase()); assert(x.j.valid && x.j.name === "Alice Martin b" && x.j.mention && x.j.date);
  x = await J("GET", "/api/mooc/verify/TXF-" + id); assert(x.j.valid, "préfixe TXF accepté");
  x = await J("GET", "/api/mooc/verify/AAAA-BBBB-CCCC"); assert.strictEqual(x.j.valid, false);
  // attestation PDF
  { const r = await fetch(base + "/api/mooc/cert/" + id + ".pdf", { headers: { host: "exemple.org" } }); assert.strictEqual(r.status, 200); assert.strictEqual(r.headers.get("content-type"), "application/pdf"); const buf = Buffer.from(await r.arrayBuffer()); assert.strictEqual(buf.subarray(0, 5).toString(), "%PDF-"); assert(buf.length > 2000 && buf.toString("latin1").includes("%%EOF"), "PDF complet"); assert.strictEqual((await fetch(base + "/api/mooc/cert/AAAA-BBBB-CCCC.pdf")).status, 404); fs.writeFileSync(path.join(os.tmpdir(), "attestation-test.pdf"), buf); }
  x = await J("GET", "/api/mooc/me", null, lc); assert.strictEqual(x.j.certs.length, 1, "attestation rattachée au compte");
  // mot de passe : l'ancienne session est invalidée ; déconnexion ; connexion
  x = await J("POST", "/api/mooc/password", { current: "un-mot-de-passe-solide", next: "un-autre-mot-de-passe-2" }, lc); assert.strictEqual(x.r.status, 200); const lc2 = x.r.headers.get("set-cookie").split(";")[0];
  assert.strictEqual((await J("GET", "/api/mooc/me", null, lc)).r.status, 401, "ancienne session invalidée"); assert.strictEqual((await J("GET", "/api/mooc/me", null, lc2)).r.status, 200);
  assert.strictEqual((await J("POST", "/api/mooc/login", { email: "ALICE@example.org", password: "un-autre-mot-de-passe-2" })).r.status, 200, "connexion insensible à la casse de l'e-mail");
  // administration : liste, révocation
  const ck = (await fetch(base + "/api/mooc/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "admin@tactx.local", password: "admin-password-123" }) })).headers.get("set-cookie").split(";")[0];
  assert.strictEqual((await J("GET", "/api/admin/mooc")).r.status, 401);
  x = await J("GET", "/api/admin/mooc", null, ck); assert.strictEqual(x.j.certs.length, 1); assert(x.j.stats.attempts >= 3 && x.j.stats.passed === 1); { const ls = x.j.learners.filter((l) => l.role !== "admin"); assert(ls.length === 1 && ls[0].modules === 14 && ls[0].certs === 1, "apprenants listés"); }
  { const lid = x.j.learners[0].id; const rs = await J("POST", `/api/admin/mooc/learners/${lid}/reset`, {}, ck); assert(rs.j.password && rs.j.password.length >= 10); assert.strictEqual((await J("GET", "/api/mooc/me", null, lc2)).r.status, 401, "réinitialisation : sessions invalidées"); assert.strictEqual((await J("POST", "/api/mooc/login", { email: "alice@example.org", password: rs.j.password })).r.status, 200); assert.strictEqual((await J("POST", "/api/mooc/login", { email: "alice@example.org", password: "un-autre-mot-de-passe-2" })).r.status, 401); }
  assert.strictEqual((await J("POST", `/api/admin/mooc/${id}/revoke`, { revoked: true }, ck)).r.status, 200); x = await J("GET", "/api/mooc/verify/" + id); assert(!x.j.valid && x.j.revoked, "attestation révoquée");
  assert.strictEqual((await J("GET", "/api/health")).j.version, require("../api/version.js"));
  { const lid = (await J("GET", "/api/admin/mooc", null, ck)).j.learners[0].id, pw = (await J("POST", `/api/admin/mooc/learners/${lid}/reset`, {}, ck)).j.password, l2 = await J("POST", "/api/mooc/login", { email: "alice@example.org", password: pw }), c3 = l2.r.headers.get("set-cookie").split(";")[0];
    assert.strictEqual((await J("POST", "/api/mooc/account/delete", { password: "faux" }, c3)).r.status, 403, "mot de passe exigé pour supprimer");
    assert.strictEqual((await J("POST", "/api/mooc/account/delete", { password: pw }, c3)).r.status, 200); assert.strictEqual((await J("POST", "/api/mooc/login", { email: "alice@example.org", password: pw })).r.status, 401, "compte supprimé");
    assert.strictEqual((await J("GET", "/api/admin/mooc", null, ck)).j.learners.filter((l) => l.role !== "admin").length, 0); }
  assert.strictEqual(require("../package.json").version, require("../api/version.js"), "package.json et api/version.js alignés"); assert(/^[12]\.\d+\.\d+$/.test(require("../api/version.js")), "version 1.x ou 2.x");
  { const db = srv.db, notes = db.prepare("SELECT version FROM notes").all().map((r) => r.version); assert(notes.includes("1.0.0") && notes.includes("1.6.0") && notes.includes("2.0.0") && notes.includes(require("../api/version.js")) && !notes.some((v) => /^v\d/.test(v)), "notes de version renumérotées : " + notes); }
  { // mise à jour : une base existante reçoit les nouvelles notes d'origine, une seule fois
    const { open } = require("../api/db.js"), f = path.join(dir, "old.db"); let o = open(f); o.db.prepare("DELETE FROM notes WHERE version=?").run("2.10.1"); o.db.prepare("DELETE FROM settings WHERE key='seeded'").run(); o.db.close();
    o = open(f); assert.strictEqual(o.db.prepare("SELECT COUNT(*) n FROM notes WHERE version=?").get("2.10.1").n, 1, "note 2.6.0 ajoutée à une base existante"); o.db.prepare("DELETE FROM notes WHERE version=?").run("2.10.1"); o.db.close();
    o = open(f); assert.strictEqual(o.db.prepare("SELECT COUNT(*) n FROM notes WHERE version=?").get("2.10.1").n, 0, "une note supprimée n'est pas rajoutée"); o.db.close(); }
  srv.close(); srv.db.close(); fs.rmSync(dir, { recursive: true, force: true }); console.log(`mooc OK (${nq} questions)`);
})().catch((e) => { console.error("ECHEC", e); process.exit(1); });
