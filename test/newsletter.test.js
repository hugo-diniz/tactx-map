/* Newsletter : abonnement avec confirmation, désabonnement (lien et « un clic »), rédaction FR/EN, test, envoi progressif, reprise, droits. */
const assert = require("assert"), fs = require("fs"), os = require("os"), path = require("path"), net = require("net"), { execFileSync } = require("child_process");
(async () => {
  const inbox = [];
  const smtp = net.createServer((c) => {
    let data = false, cur = "", msg = [], buf = ""; c.write("220 fake ESMTP\r\n");
    c.on("data", (d) => { buf += d; let i; while ((i = buf.indexOf("\r\n")) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 2);
      if (data) { if (l === ".") { data = false; inbox.push({ raw: msg.join("\r\n"), to: cur }); msg = []; c.write(/boom@/.test(cur) ? "550 refused\r\n" : "250 queued\r\n"); } else msg.push(l.startsWith("..") ? l.slice(1) : l); continue; }
      if (/^EHLO/i.test(l)) c.write("250 fake\r\n"); else if (/^MAIL FROM/i.test(l)) c.write("250 ok\r\n"); else if (/^RCPT TO:<([^>]+)>/i.test(l)) { cur = l.match(/<([^>]+)>/)[1]; c.write("250 ok\r\n"); }
      else if (/^DATA/i.test(l)) { data = true; c.write("354 go\r\n"); } else if (/^QUIT/i.test(l)) { c.write("221 bye\r\n"); c.end(); } else c.write("250 ok\r\n"); } });
  });
  await new Promise((r) => smtp.listen(0, "127.0.0.1", r));
  Object.assign(process.env, { SMTP_HOST: "127.0.0.1", SMTP_PORT: String(smtp.address().port), SMTP_ALLOW_PLAIN: "1", MAIL_FROM: "TACTX MW <news@tactx.example>", PUBLIC_URL: "https://tactx.example", NEWSLETTER_DELAY_MS: "5", NEWSLETTER_FOOTER: "TACTX MW — 1 rue Exemple" });
  const { createServer } = require("../api/server.js"), { mdHtml } = require("../api/newsletter.js");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nl-")), file = path.join(dir, "t.db");
  let srv = createServer({ file, adminPassword: "admin-password-123", log() {}, ocr: false });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const J = (m, p, b, c, h) => fetch(base + p, { method: m, headers: { ...(b !== undefined ? { "content-type": "application/json" } : {}), ...(c ? { cookie: c } : {}), ...(h || {}) }, body: b !== undefined && m !== "GET" ? JSON.stringify(b) : undefined }).then(async (r) => ({ r, j: await r.json().catch(() => null) }));
  const wait = async (n) => { for (let i = 0; i < 100 && inbox.length < n; i++) await new Promise((r) => setTimeout(r, 30)); assert(inbox.length >= n, "e-mail attendu (" + inbox.length + "/" + n + ")"); return inbox[n - 1]; };
  const dec = (raw) => execFileSync("python3", ["-c", "import sys,email,email.policy;m=email.message_from_bytes(sys.stdin.buffer.read(),policy=email.policy.default);\nfor p in m.walk():\n  if p.get_content_type() in('text/plain','text/html'):print('==',p.get_content_type());print(p.get_content())\nprint('==H');print(m['Subject']);print(m['List-Unsubscribe']);print(m['List-Unsubscribe-Post']);print(m['Precedence'])"], { input: raw }).toString();
  const tokOf = (s, k) => decodeURIComponent(s.match(new RegExp(k + "=([^\\s\"<>&]+)"))[1]);

  // configuration publique et protection des routes
  assert.strictEqual((await J("GET", "/api/newsletter/config")).j.enabled, true);
  assert.strictEqual((await J("GET", "/api/admin/newsletter")).r.status, 401, "administration : connexion requise");
  const adm = (await J("POST", "/api/mooc/login", { email: "admin@tactx.local", password: "admin-password-123" })).r.headers.get("set-cookie").split(";")[0];
  const user = (await J("POST", "/api/mooc/register", { email: "paul@example.org", name: "Paul", password: "un-mot-de-passe-solide" })), uc = user.r.headers.get("set-cookie").split(";")[0];
  assert.strictEqual((await J("GET", "/api/admin/newsletter", undefined, uc)).r.status, 403, "un compte normal n'est pas administrateur");
  await wait(1); const n0 = inbox.length;                                                        // l'inscription envoie déjà un e-mail de confirmation de compte
  // abonnement public : confirmation par e-mail
  assert.strictEqual((await J("POST", "/api/newsletter/subscribe", { email: "pas-un-mail" })).r.status, 400);
  let x = await J("POST", "/api/newsletter/subscribe", { email: "Alice@Example.org", lang: "en" }); assert.deepStrictEqual(x.j, { ok: true, pending: true });
  const c1 = await wait(n0 + 1), d1 = dec(c1.raw); assert.strictEqual(c1.to, "alice@example.org"); assert(/Confirm your subscription/.test(d1) && /\/newsletter\/\?confirm=/.test(d1), "e-mail de confirmation en anglais");
  assert.strictEqual((await J("POST", "/api/newsletter/subscribe", { email: "alice@example.org", lang: "en" })).r.status, 200, "réinscription : même réponse, pas de doublon");
  assert.strictEqual((await J("GET", "/api/admin/newsletter", undefined, adm)).j.counts.pending, 1);
  const tk = tokOf(d1, "confirm"); assert.strictEqual((await J("POST", "/api/newsletter/confirm", { t: tk.slice(0, -1) + (tk.endsWith("A") ? "B" : "A") })).r.status, 400, "jeton altéré refusé");
  assert.strictEqual((await J("POST", "/api/newsletter/confirm", { t: tk })).j.lang, "en");
  assert.strictEqual((await J("POST", "/api/newsletter/subscribe", { email: "bot@example.org", website: "http://spam" })).j.pending, true); assert.strictEqual((await J("GET", "/api/admin/newsletter", undefined, adm)).j.subscribers.length, 1, "champ piège : rien enregistré");
  // un abonné via son compte (adresse non confirmée → confirmation demandée), un autre ajouté par l'administrateur
  assert.strictEqual((await J("PUT", "/api/me/newsletter", { subscribe: true, lang: "fr" }, uc)).j.status, "pending");
  assert.strictEqual((await J("GET", "/api/me/newsletter", undefined, uc)).j.status, "pending");
  const add = (await J("POST", "/api/admin/newsletter/subscribers", { emails: "bob@example.org, Carla@example.org;\nboom@example.org alice@example.org nope", lang: "fr" }, adm)).j;
  assert.deepStrictEqual([add.added, add.existing, add.invalid.length], [3, 1, 1]);
  const pc = await wait(n0 + 3); assert(/abonnement/i.test(dec(pc.raw)), "confirmation en français pour le compte"); await J("POST", "/api/newsletter/confirm", { t: tokOf(dec(pc.raw), "confirm") });
  assert.strictEqual((await J("GET", "/api/me/newsletter", undefined, uc)).j.status, "active");
  const state = (await J("GET", "/api/admin/newsletter", undefined, adm)).j; assert.deepStrictEqual(state.counts, { active: 5, pending: 0, unsub: 0 });
  // rédaction : validations, aperçu sûr, test
  assert.strictEqual((await J("POST", "/api/admin/newsletter/save", { subject_fr: "x" }, adm)).r.status, 400, "texte requis");
  const evil = "**Gras** <script>alert(1)</script> [lien](https://tactx.example/x) [mauvais](javascript:alert(1))";
  assert(!/<script/i.test(mdHtml(evil)) && !/href="javascript/i.test(mdHtml(evil)) && /<strong>Gras/.test(mdHtml(evil)), "HTML échappé, liens http(s) uniquement");
  const nlw = (await J("POST", "/api/admin/newsletter/save", { subject_fr: "Nouveautés de novembre", subject_en: "November news", body_fr: "## Bonjour\n\nLa formation est en ligne.\n\n- Modules\n- Examen", body_en: "## Hello\n\nThe course is online.", audience: "all" }, adm)).j; assert.strictEqual(nlw.status, "draft");
  const pv = (await J("POST", "/api/admin/newsletter/preview", { subject_fr: "S", body_fr: evil, lang: "fr" }, adm)).j; assert(/<strong>/.test(pv.html) && !/<script/i.test(pv.html));
  const pv2 = (await J("POST", "/api/admin/newsletter/preview", { subject_fr: "S", body_fr: "> note\n\n[[Go]](https://tactx.dev/x)\n\n---\n\ntexte", illustration: "compass", lang: "fr" }, adm)).j;
  assert(/ill-compass\.png/.test(pv2.html) && /mark\.png/.test(pv2.html) && />Go/.test(pv2.html) && /href="https:\/\/tactx\.dev\/x"/.test(pv2.html) && /<hr|border-top/.test(pv2.html) && /note/.test(pv2.html), "mise en forme de marque");
  const nt = inbox.length; assert.strictEqual((await J("POST", `/api/admin/newsletter/${nlw.id}/test`, { to: "moi@example.org", lang: "en" }, adm)).r.status, 200);
  const tm = await wait(nt + 1), td = dec(tm.raw); assert(/\[TEST\] November news/.test(td) && /The course is online/.test(td));
  // envoi réel : chacun reçoit sa langue, avec en-têtes de désabonnement ; l'échec d'un destinataire n'arrête pas l'envoi
  const before = inbox.length; x = await J("POST", `/api/admin/newsletter/${nlw.id}/send`, {}, adm); assert.strictEqual(x.j.total, 5);
  for (let i = 0; i < 200; i++) { const d = (await J("GET", `/api/admin/newsletter/${nlw.id}`, undefined, adm)).j; if (!d.sending && d.status !== "sending") break; await new Promise((r) => setTimeout(r, 30)); }
  const fin = (await J("GET", `/api/admin/newsletter/${nlw.id}`, undefined, adm)).j; assert.strictEqual(fin.status, "partial"); assert.deepStrictEqual([fin.ok, fin.failed], [4, 1]); assert(fin.errors[0].email === "boom@example.org");
  const got = inbox.slice(before); assert.strictEqual(got.length, 5); const toA = got.find((g) => g.to === "alice@example.org"), toB = got.find((g) => g.to === "bob@example.org");
  const da = dec(toA.raw), db_ = dec(toB.raw); assert(/Subject: November news|^November news/m.test(da) && /The course is online/.test(da), "abonnée anglaise : version anglaise"); assert(/Nouveautés de novembre/.test(db_) && /La formation est en ligne/.test(db_), "abonné français : version française");
  assert(/List-Unsubscribe-Post|List-Unsubscribe=One-Click/.test(da) && /\/api\/newsletter\/unsubscribe\?t=/.test(da) && /Precedence: bulk|^bulk$/m.test(da) && /1 rue Exemple/.test(da), "en-têtes, pied de page et mention d'expéditeur");
  { const k0 = inbox.length; assert.strictEqual((await J("POST", `/api/admin/newsletter/${nlw.id}/send`, {}, adm)).r.status, 200, "après un envoi partiel, on peut réessayer");   // seuls les échecs sont renvoyés
    for (let i = 0; i < 200; i++) { if ((await J("GET", `/api/admin/newsletter/${nlw.id}`, undefined, adm)).j.status !== "sending") break; await new Promise((r) => setTimeout(r, 30)); }
    assert.strictEqual(inbox.length - k0, 1, "un seul destinataire retenté"); assert.strictEqual((await J("GET", `/api/admin/newsletter/${nlw.id}`, undefined, adm)).j.ok, 4); }
  // désabonnement : lien de la page (JSON) et « un clic » (POST sans JSON, jeton dans l'URL)
  const ut = tokOf(da, "unsub"), t2 = tokOf(dec(toB.raw), "t");
  assert.strictEqual((await J("POST", "/api/newsletter/unsubscribe", { t: ut })).r.status, 200);
  const oc = await fetch(`${base}/api/newsletter/unsubscribe?t=${encodeURIComponent(t2)}`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "List-Unsubscribe=One-Click" }); assert.strictEqual(oc.status, 200);
  assert.strictEqual((await J("POST", "/api/newsletter/unsubscribe", { t: "1.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" })).r.status, 400);
  const st = (await J("GET", "/api/admin/newsletter", undefined, adm)).j.counts; assert.deepStrictEqual([st.active, st.unsub], [3, 2]);
  // deuxième envoi : les désabonnés sont exclus ; l'administrateur ne peut pas réinscrire un désabonné
  assert.strictEqual((await J("POST", "/api/admin/newsletter/subscribers", { emails: "alice@example.org" }, adm)).j.existing, 1);
  const n2 = (await J("POST", `/api/admin/newsletter/${nlw.id}/duplicate`, {}, adm)).j; assert.strictEqual(n2.status, "draft");
  const b2 = inbox.length; await J("POST", `/api/admin/newsletter/${n2.id}/send`, {}, adm); for (let i = 0; i < 200; i++) { if ((await J("GET", `/api/admin/newsletter/${n2.id}`, undefined, adm)).j.status !== "sending") break; await new Promise((r) => setTimeout(r, 30)); }
  assert(inbox.slice(b2).every((g) => !["alice@example.org", "bob@example.org"].includes(g.to)), "désabonnés exclus");
  assert.strictEqual((await J("POST", "/api/admin/newsletter/save", { id: nlw.id, subject_fr: "x", body_fr: "y" }, adm)).r.status, 409, "une newsletter déjà envoyée n'est plus modifiable");
  // export CSV et suppression
  const csv = await (await fetch(base + "/api/admin/newsletter/export", { headers: { cookie: adm } })).text(); assert(/^email,nom,langue/.test(csv) && /bob@example.org/.test(csv));
  assert.strictEqual((await J("DELETE", `/api/admin/newsletter/subscribers/${state.subscribers[0].id}`, {}, adm)).r.status, 200);
  // redémarrage pendant un envoi : marqué « interrompu », reprise sans doublon
  srv.close(); const { open } = require("../api/db.js"); { const o = open(file); o.db.prepare("UPDATE newsletters SET status='sending' WHERE id=?").run(n2.id); o.db.close(); }
  srv = createServer({ file, adminPassword: "admin-password-123", log() {}, ocr: false }); await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const base2 = `http://127.0.0.1:${srv.address().port}`; const k = await fetch(base2 + `/api/admin/newsletter/${n2.id}`, { headers: { cookie: adm } }).then((r) => r.json()); assert.strictEqual(k.status, "interrupted");
  // sans SMTP : désactivé
  delete process.env.SMTP_HOST; const off = createServer({ file: path.join(dir, "off.db"), adminPassword: "admin-password-123", log() {}, ocr: false }); await new Promise((r) => off.listen(0, "127.0.0.1", r));
  assert.strictEqual((await fetch(`http://127.0.0.1:${off.address().port}/api/newsletter/config`).then((r) => r.json())).enabled, false);
  srv.close(); off.close(); smtp.close(); console.log("newsletter OK");
  setTimeout(() => process.exit(0), 50);
})().catch((e) => { console.error(e); process.exit(1); });
