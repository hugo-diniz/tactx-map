/* E-mail : client SMTP (serveur factice local), confirmation d'adresse, réinitialisation du mot de passe, jetons à usage unique. */
const assert = require("assert"), fs = require("fs"), os = require("os"), path = require("path"), net = require("net");
const { createMailer, qp } = require("../api/mail.js");
(async () => {
  assert.strictEqual(qp("é=a"), "=C3=A9=3Da");
  const inbox = []; let auth = null;
  const smtp = net.createServer((c) => {
    let data = false, cur = "", msg = []; c.write("220 fake ESMTP\r\n"); let buf = "";
    c.on("data", (d) => { buf += d; let i; while ((i = buf.indexOf("\r\n")) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 2);
      if (data) { if (l === ".") { data = false; inbox.push({ raw: msg.join("\r\n"), to: cur }); msg = []; c.write("250 queued\r\n"); } else msg.push(l.startsWith("..") ? l.slice(1) : l); continue; }
      if (/^EHLO/i.test(l)) c.write("250-fake\r\n250 AUTH PLAIN LOGIN\r\n"); else if (/^AUTH PLAIN/i.test(l)) { auth = Buffer.from(l.slice(11), "base64").toString(); c.write("235 ok\r\n"); }
      else if (/^MAIL FROM/i.test(l)) c.write("250 ok\r\n"); else if (/^RCPT TO:<([^>]+)>/i.test(l)) { cur = l.match(/<([^>]+)>/)[1]; c.write("250 ok\r\n"); } else if (/^DATA/i.test(l)) { data = true; c.write("354 go\r\n"); } else if (/^QUIT/i.test(l)) { c.write("221 bye\r\n"); c.end(); } else c.write("500 ?\r\n"); } });
  });
  await new Promise((r) => smtp.listen(0, "127.0.0.1", r)); const port = smtp.address().port;
  const env = { SMTP_HOST: "127.0.0.1", SMTP_PORT: String(port), SMTP_USER: "u@example.org", SMTP_PASS: "secret", SMTP_ALLOW_PLAIN: "1", MAIL_FROM: "TACTX MW <no-reply@example.org>" };
  assert.strictEqual(createMailer({}).enabled, false, "désactivé sans SMTP_HOST");
  // en clair refusé par défaut quand une authentification est demandée
  await assert.rejects(createMailer({ ...env, SMTP_ALLOW_PLAIN: "" }).send({ to: "a@b.fr", subject: "x", text: "y" }), /STARTTLS/);
  const m = createMailer(env, () => {}); assert(m.enabled);
  await m.send({ to: "Zoé <zoe@example.org>", subject: "Réinitialisation — é", text: "Ligne 1\n.point seul au début\nÉté très long " + "x".repeat(200) });
  assert.strictEqual(auth, "\0u@example.org\0secret"); const g = inbox[0]; assert.strictEqual(g.to, "zoe@example.org"); assert(/^Subject: =\?UTF-8\?B\?/m.test(g.raw) && /charset=UTF-8/.test(g.raw) && /^\.point seul/m.test(g.raw.replace(/^\.\./gm, ".")), g.raw);
  assert(!/[^\x00-\x7f]/.test(g.raw), "message 7 bits"); await assert.rejects(m.send({ to: "a@b.fr\r\nBcc: x@y.fr", subject: "x", text: "y" }), /invalide/);
  // via l'API
  Object.assign(process.env, env, { PUBLIC_URL: "https://tactx.example" }); const { createServer } = require("../api/server.js");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mail-")), srv = createServer({ file: path.join(dir, "t.db"), adminPassword: "admin-password-123", log() {}, ocr: false });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const J = (mm, p, b, c) => fetch(base + p, { method: mm, headers: { "content-type": "application/json", ...(c ? { cookie: c } : {}) }, body: b && mm !== "GET" ? JSON.stringify(b) : undefined }).then(async (r) => ({ r, j: await r.json().catch(() => null) }));
  const wait = async (n) => { for (let i = 0; i < 60 && inbox.length < n; i++) await new Promise((r) => setTimeout(r, 50)); assert(inbox.length >= n, "e-mail reçu"); return inbox[n - 1].raw; };
  const tok = (raw, k) => decodeURIComponent(require("node:child_process").execFileSync("python3", ["-c", "import sys,quopri;print(quopri.decodestring(sys.stdin.buffer.read()).decode())"], { input: raw.split("\r\n\r\n").slice(1).join("\r\n\r\n") }).toString().match(new RegExp("/mooc/#/" + k + "/(\\S+)"))[1]);
  assert.strictEqual((await J("GET", "/api/mooc/session")).j.mail, true);
  const reg = await J("POST", "/api/mooc/register", { email: "zoe@example.org", name: "Zoé Martin", password: "un-mot-de-passe-solide", lang: "en" }), c = reg.r.headers.get("set-cookie").split(";")[0]; assert.strictEqual(reg.j.verified, false);
  const v = await wait(2); assert(/^Subject: =\?UTF-8\?B\?/m.test(v)); assert(Buffer.from(v.match(/^Subject: =\?UTF-8\?B\?([^?]+)/m)[1], "base64").toString().startsWith("Confirm your e-mail"), "message en anglais");
  const vt = tok(v, "verifier"); assert.strictEqual((await J("POST", "/api/mooc/verify/confirm", { token: vt + "x" })).r.status, 400, "jeton altéré refusé");
  // l'examen est refusé tant que l'adresse n'est pas confirmée
  let x = await J("POST", "/api/mooc/exam/start", {}, c); assert.strictEqual(x.r.status, 403); assert(/e-mail/i.test(x.j.error));
  assert.strictEqual((await J("POST", "/api/mooc/verify/confirm", { token: vt })).r.status, 200); assert.strictEqual((await J("GET", "/api/mooc/me", null, c)).j.verified, true);
  x = await J("POST", "/api/mooc/exam/start", {}, c); assert(/QCM/.test(x.j.error), "après confirmation, on passe à la règle suivante (QCM à valider)");
  assert.strictEqual((await J("POST", "/api/mooc/verify/send", {}, c)).j.sent, false, "déjà confirmée : rien à envoyer");
  // mot de passe oublié : réponse identique pour un compte inconnu, un seul e-mail pour le compte existant
  const n0 = inbox.length; assert.strictEqual((await J("POST", "/api/mooc/password/forgot", { email: "inconnu@example.org" })).r.status, 200); assert.strictEqual((await J("POST", "/api/mooc/password/forgot", { email: "zoe@example.org", lang: "fr" })).r.status, 200);
  const rs = await wait(n0 + 1); await new Promise((r) => setTimeout(r, 150)); assert.strictEqual(inbox.length, n0 + 1, "aucun e-mail pour un compte inconnu"); const rt = tok(rs, "reinit");
  assert.strictEqual((await J("POST", "/api/mooc/password/reset", { token: rt, password: "court" })).r.status, 400);
  assert.strictEqual((await J("POST", "/api/mooc/password/reset", { token: rt, password: "nouveau-mot-de-passe-solide" })).r.status, 200);
  assert.strictEqual((await J("POST", "/api/mooc/password/reset", { token: rt, password: "encore-un-autre-mot-de-passe" })).r.status, 400, "lien à usage unique");
  assert.strictEqual((await J("GET", "/api/mooc/me", null, c)).r.status, 401, "anciennes sessions invalidées");
  assert.strictEqual((await J("POST", "/api/mooc/login", { email: "zoe@example.org", password: "nouveau-mot-de-passe-solide" })).r.status, 200);
  // admin : test d'envoi
  const ad = await fetch(base + "/api/mooc/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "admin@tactx.local", password: "admin-password-123" }) }); const ac = ad.headers.get("set-cookie").split(";")[0];
  const t = await J("POST", "/api/admin/system/mail-test", { to: "admin@example.org", lang: "en" }, ac); assert.strictEqual(t.r.status, 200, JSON.stringify(t.j)); assert.strictEqual(inbox[inbox.length - 1].to, "admin@example.org");
  assert((await J("GET", "/api/admin/system", null, ac)).j.mail.host === "127.0.0.1");
  srv.close(); srv.db.close(); smtp.close(); fs.rmSync(dir, { recursive: true, force: true }); console.log("mail OK");
})().catch((e) => { console.error(e); process.exit(1); });
