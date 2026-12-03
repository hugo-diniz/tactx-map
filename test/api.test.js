/* Test de l'API TACTX MW : notes publiques, administrateur = compte avec rôle, CRUD protégé, droits. */
const assert = require("assert"), os = require("os"), path = require("path"), fs = require("fs"), { createServer } = require("../api/server.js");
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tmw-")), logs = [], srv = createServer({ file: path.join(dir, "t.db"), adminPassword: "", log: (m) => logs.push(m) });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const pw = (logs.join("\n").match(/mot de passe initial (\S+)/) || [])[1]; assert(pw && pw.length >= 10, "mot de passe initial journalisé");
  const J = (m, p, b, c) => fetch(base + p, { method: m, headers: { "content-type": "application/json", ...(c ? { cookie: c } : {}) }, body: b ? JSON.stringify(b) : undefined }).then(async (r) => ({ r, j: await r.json() }));
  let x = await J("GET", "/api/notes"); assert.strictEqual(x.r.status, 200); assert(x.j.length >= 5 && x.j[0].published); assert(!("password" in x.j[0]));
  assert.strictEqual((await J("GET", "/api/admin/notes")).r.status, 401); assert.strictEqual((await J("POST", "/api/admin/notes", { title_fr: "x" })).r.status, 401);
  assert.strictEqual((await J("POST", "/api/login", { password: pw })).r.status, 404, "plus de connexion administrateur séparée");
  x = await J("POST", "/api/mooc/login", { email: "admin@tactx.local", password: "mauvais" }); assert.strictEqual(x.r.status, 401);
  x = await J("POST", "/api/mooc/login", { email: "admin@tactx.local", password: pw }); assert.strictEqual(x.r.status, 200); assert.strictEqual(x.j.admin, true); const ck = x.r.headers.get("set-cookie").split(";")[0]; assert(/HttpOnly/.test(x.r.headers.get("set-cookie")) && /SameSite=Strict/.test(x.r.headers.get("set-cookie")));
  assert.strictEqual((await J("GET", "/api/admin/me", null, "tmw_learner=forge.sig")).r.status, 401);
  { const u = await J("POST", "/api/mooc/register", { email: "simple@example.org", name: "Simple Utilisateur", password: "un-mot-de-passe-solide" }), uc = u.r.headers.get("set-cookie").split(";")[0]; assert.strictEqual(u.j.admin, false);
    for (const [m, p] of [["GET", "/api/admin/notes"], ["GET", "/api/admin/me"], ["GET", "/api/admin/system"], ["GET", "/api/admin/mooc"]]) assert.strictEqual((await J(m, p, null, uc)).r.status, 403, "un compte ordinaire n'administre rien : " + p);
    assert.strictEqual((await J("POST", "/api/admin/notes", { title_fr: "x" }, uc)).r.status, 403); assert.strictEqual((await J("PUT", "/api/admin/mooc/learners/2/role", { role: "admin" }, uc)).r.status, 403, "pas d'auto-promotion");
    const lid = (await J("GET", "/api/admin/mooc", null, ck)).j.learners.find((l) => l.email === "simple@example.org").id;
    assert.strictEqual((await J("PUT", `/api/admin/mooc/learners/${lid}/role`, { role: "admin" }, ck)).r.status, 200); assert.strictEqual((await J("GET", "/api/admin/me", null, uc)).r.status, 200, "promu administrateur");
    assert.strictEqual((await J("PUT", `/api/admin/mooc/learners/${lid}/role`, { role: "user" }, ck)).r.status, 200); assert.strictEqual((await J("GET", "/api/admin/me", null, uc)).r.status, 403, "rôle retiré");
    assert.strictEqual((await J("PUT", "/api/admin/mooc/learners/1/role", { role: "user" }, ck)).r.status, 409, "il reste toujours un administrateur"); assert.strictEqual((await J("POST", "/api/mooc/account/delete", { password: pw }, ck)).r.status, 409, "le dernier admin ne peut pas se supprimer"); }
  x = await J("POST", "/api/admin/notes", { version: "v9", category: "fix", title_fr: "Titre <b>FR</b>", title_en: "Title", body_fr: "Corps", body_en: "Body", published: false, date: "2027-01-01" }, ck); assert.strictEqual(x.r.status, 201); const id = x.j.id; assert.strictEqual(x.j.published, false);
  assert(!(await J("GET", "/api/notes")).j.some((n) => n.id === id), "brouillon invisible au public");
  x = await J("PUT", `/api/admin/notes/${id}`, { ...x.j, published: true, title_en: "Title 2" }, ck); assert.strictEqual(x.r.status, 200); assert.strictEqual(x.j.title_en, "Title 2");
  const pub = (await J("GET", "/api/notes")).j; assert(pub.some((n) => n.id === id)); assert.strictEqual(pub[0].id, id, "tri par date décroissante");
  assert.strictEqual((await J("POST", "/api/admin/notes", { version: "v" }, ck)).r.status, 400, "titre requis");
  assert.strictEqual((await fetch(base + "/api/admin/notes", { method: "POST", headers: { cookie: ck, "content-type": "text/plain" }, body: "{}" })).status, 415);
  assert.strictEqual((await J("PUT", "/api/admin/site", { banner_fr: "Maintenance", banner_en: "Maintenance", version: "v8" }, ck)).r.status, 200); assert.strictEqual((await J("GET", "/api/site")).j.banner_fr, "Maintenance");
  assert.strictEqual((await J("DELETE", `/api/admin/notes/${id}`, null, ck)).r.status, 200); assert.strictEqual((await J("DELETE", `/api/admin/notes/${id}`, null, ck)).r.status, 404);
  /* contenu des sections + contact */
  x = await J("GET", "/api/content"); assert.strictEqual(x.r.status, 200); for (const k of ["hero", "context", "goals", "solution", "timeline", "budget", "team", "risks", "cta", "history", "library"]) assert(k in x.j, "section " + k);
  assert.strictEqual((await J("PUT", "/api/admin/content/hero", { value: {} })).r.status, 401, "écriture du contenu protégée");
  const hero = x.j.hero; assert.strictEqual((await J("PUT", "/api/admin/content/hero", { value: [1] }, ck)).r.status, 400, "le type doit rester le même"); assert.strictEqual((await J("PUT", "/api/admin/content/inconnu", { value: {} }, ck)).r.status, 404);
  assert.strictEqual((await J("PUT", "/api/admin/content/hero", { value: { ...hero, tagline: { fr: "Nouveau slogan", en: "New tagline" } } }, ck)).r.status, 200); assert.strictEqual((await J("GET", "/api/content")).j.hero.tagline.fr, "Nouveau slogan");
  assert.strictEqual((await J("DELETE", "/api/admin/content/hero", null, ck)).r.status, 200); assert.deepStrictEqual((await J("GET", "/api/content")).j.hero, hero, "contenu d'origine rétabli");
  const good = { kind: "join", name: "Alex", email: "alex@example.org", message: "Je voudrais rejoindre l'équipe.", lang: "fr" };
  assert.strictEqual((await J("POST", "/api/contact", { ...good, email: "pas-un-mail" })).r.status, 400); assert.strictEqual((await J("POST", "/api/contact", { ...good, message: "ok" })).r.status, 400);
  assert.strictEqual((await J("POST", "/api/contact", { ...good, website: "http://spam" })).r.status, 200); assert.strictEqual((await J("GET", "/api/admin/messages", null, ck)).j.length, 0, "robot (champ piège) ignoré");
  assert.strictEqual((await J("GET", "/api/admin/messages")).r.status, 401, "messages réservés à l'admin");
  assert.strictEqual((await J("POST", "/api/contact", good)).r.status, 201); const ms = (await J("GET", "/api/admin/messages", null, ck)).j; assert.strictEqual(ms.length, 1); assert.strictEqual(ms[0].kind, "join"); assert(!("ip" in ms[0]));
  assert.strictEqual((await J("PUT", `/api/admin/messages/${ms[0].id}`, { handled: true }, ck)).r.status, 200); assert.strictEqual((await J("GET", "/api/admin/messages", null, ck)).j[0].handled, true);
  for (let i = 0; i < 4; i++) await J("POST", "/api/contact", good); assert.strictEqual((await J("POST", "/api/contact", good)).r.status, 429, "limite de 5 messages par heure");
  assert.strictEqual((await J("DELETE", `/api/admin/messages/${ms[0].id}`, null, ck)).r.status, 200);
  // système : état, sauvegarde cohérente, téléchargement, rotation
  assert.strictEqual((await J("GET", "/api/admin/system")).r.status, 401, "système réservé à l'admin");
  x = await J("GET", "/api/admin/system", null, ck); assert.strictEqual(x.r.status, 200); assert(x.j.db.bytes > 0 && x.j.node && Array.isArray(x.j.backups), "état système");
  x = await J("POST", "/api/admin/system/backup", {}, ck); assert.strictEqual(x.r.status, 201); assert(/^tactx-\d{8}-\d{6}\.db$/.test(x.j.name) && x.j.size > 0, "sauvegarde créée");
  { const d = await fetch(base + "/api/admin/system/backup/" + x.j.name, { headers: { cookie: ck } }); assert.strictEqual(d.status, 200); const buf = Buffer.from(await d.arrayBuffer()); assert.strictEqual(buf.subarray(0, 15).toString(), "SQLite format 3", "la sauvegarde est une base SQLite"); assert.strictEqual((await fetch(base + "/api/admin/system/backup/" + x.j.name)).status, 401, "téléchargement protégé"); assert.strictEqual((await fetch(base + "/api/admin/system/backup/..%2Ftactx.db", { headers: { cookie: ck } })).status, 404, "pas de traversée de répertoire"); }
  srv.close(); srv.db.close(); fs.rmSync(dir, { recursive: true, force: true });
  // ADMIN_EMAIL / ADMIN_PASSWORD : compte administrateur créé ou promu, mot de passe de l'environnement prioritaire
  const s2 = createServer({ file: path.join(dir, "u.db"), adminPassword: "env-secret-123", adminEmail: "chef@example.org", log() {} }); await new Promise((r) => s2.listen(0, "127.0.0.1", r)); const b2 = `http://127.0.0.1:${s2.address().port}`;
  const r2 = await fetch(b2 + "/api/mooc/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "chef@example.org", password: "env-secret-123" }) }); assert.strictEqual(r2.status, 200); assert.strictEqual((await r2.json()).admin, true);
  s2.close(); s2.db.close(); console.log("api OK");
})().catch((e) => { console.error("ECHEC", e); process.exit(1); });
