/* Newsletter de bout en bout (Chromium) : formulaire public, confirmation, rédaction dans l'admin, aperçu, envoi, désabonnement. */
const { chromium } = require("playwright"), assert = require("assert"), fs = require("fs"), os = require("os"), path = require("path"), net = require("net");
(async () => {
  const inbox = [], smtp = net.createServer((c) => { let data = false, cur = "", msg = [], buf = ""; c.write("220 fake\r\n");
    c.on("data", (d) => { buf += d; let i; while ((i = buf.indexOf("\r\n")) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 2);
      if (data) { if (l === ".") { data = false; inbox.push({ raw: msg.join("\r\n"), to: cur }); msg = []; c.write("250 queued\r\n"); } else msg.push(l.startsWith("..") ? l.slice(1) : l); continue; }
      if (/^EHLO/i.test(l)) c.write("250 fake\r\n"); else if (/^RCPT TO:<([^>]+)>/i.test(l)) { cur = l.match(/<([^>]+)>/)[1]; c.write("250 ok\r\n"); } else if (/^DATA/i.test(l)) { data = true; c.write("354 go\r\n"); } else if (/^QUIT/i.test(l)) { c.write("221 bye\r\n"); c.end(); } else c.write("250 ok\r\n"); } }); });
  await new Promise((r) => smtp.listen(0, "127.0.0.1", r)); const PORT = 4617;
  Object.assign(process.env, { SMTP_HOST: "127.0.0.1", SMTP_PORT: String(smtp.address().port), SMTP_ALLOW_PLAIN: "1", MAIL_FROM: "TACTX MW <news@tactx.example>", PUBLIC_URL: "http://localhost:" + PORT, NEWSLETTER_DELAY_MS: "5" });
  const { start } = require("../dev/server.js"), db = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "nle-")), "e.db"), s = await start(PORT, db, "mot-de-passe-test-1"), base = "http://localhost:" + PORT, out = process.env.E2E_OUT || "/tmp/e2e"; fs.mkdirSync(out, { recursive: true });
  const qp = (raw) => require("node:child_process").execFileSync("python3", ["-c", "import sys,email,email.policy;m=email.message_from_bytes(sys.stdin.buffer.read(),policy=email.policy.default);b=m.get_body(preferencelist=('plain',));print(b.get_content())"], { input: raw }).toString();
  const wait = async (n) => { for (let i = 0; i < 100 && inbox.length < n; i++) await new Promise((r) => setTimeout(r, 50)); assert(inbox.length >= n, "e-mail attendu"); return inbox[n - 1]; };
  const b = await chromium.launch(), errs = [], ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: "fr-FR" }), page = await ctx.newPage(); page.on("pageerror", (e) => errs.push(String(e)));
  // 1. formulaire public sur l'accueil
  await page.goto(base + "/"); await page.waitForSelector("#news:not([hidden])"); assert(/newsletter/i.test(await page.textContent("#news h2")));
  await page.fill("#news input[type=email]", "lecteur@example.org"); await page.click("#news button"); await page.waitForFunction(() => /confirmation/i.test(document.querySelector("#news .msg").textContent));
  const c = await wait(1); assert.strictEqual(c.to, "lecteur@example.org"); const link = qp(c.raw).match(/https?:\/\/\S+confirm=\S+/)[0];
  await page.goto(link); await page.waitForFunction(() => /abonné/.test(document.getElementById("p").textContent)); await page.screenshot({ path: out + "/news-1-confirm.png" });
  // 2. administration : onglet Newsletter
  await page.goto(base + "/account/"); await page.waitForSelector(".auth"); await page.fill('input[name="email"]', "admin@tactx.local"); await page.fill('input[name="password"]', "mot-de-passe-test-1"); await page.click('form button[type="submit"]'); await page.waitForSelector(".tabs");
  await page.goto(base + "/admin/"); await page.waitForSelector("#app:not([hidden])"); await page.click('.tabs [data-t="news"]'); await page.waitForFunction(() => document.getElementById("nl-kpi").children.length === 4);
  assert(/1/.test(await page.textContent("#nl-kpi .kpi:first-child b")), "un abonné actif"); assert(await page.locator("#nl-off").isHidden(), "courrier configuré");
  await page.fill('#nl-add [name="emails"]', "zoe@example.org, yan@example.org"); await page.check('#nl-add [name="ok"]'); await page.click('#nl-add button[type="submit"]'); await page.waitForFunction(() => /2 ajoutée/.test(document.getElementById("nl-amsg").textContent));
  await page.click("#nl-new"); await page.fill('#nl-ed [name="subject_fr"]', "Les nouveautés de novembre"); await page.fill('#nl-ed [name="body_fr"]', "## Bonjour\n\nLa **formation** est en ligne : [ouvrir](https://tactx.example/mooc/)\n\n- Modules\n- Examen\n\n<script>window.__x=1</script>");
  await page.fill('#nl-ed [name="subject_en"]', "November news"); await page.fill('#nl-ed [name="body_en"]', "The **course** is online.");
  await page.click("#nl-pfr"); await page.waitForSelector("#nl-prev:not([hidden])"); const fr = page.frameLocator("#nl-prev"); await fr.locator("h2").waitFor(); assert(/Bonjour/.test(await fr.locator("h2").textContent())); assert.strictEqual(await fr.locator("script").count(), 0, "aperçu sans script");
  await page.screenshot({ path: out + "/news-2-admin.png", fullPage: true });
  const before = inbox.length; await page.fill("#nl-to", "moi@example.org"); await page.click("#nl-test"); await page.waitForFunction(() => /Test envoyé/.test(document.getElementById("nl-emsg").textContent)); assert(/\[TEST\]/.test(Buffer.from(((await wait(before + 1)).raw.match(/^Subject: =\?UTF-8\?B\?(\S+)\?=/m) || [])[1] || "", "base64").toString()), "test marqué");
  page.once("dialog", (d) => d.accept()); const b2 = inbox.length; await page.click("#nl-send"); await page.waitForFunction(() => /Envoyée/.test(document.getElementById("nl-rows").textContent), null, { timeout: 15000 });
  assert.strictEqual(inbox.length - b2, 3, "trois abonnés actifs"); assert(/3 \/ 3/.test(await page.textContent("#nl-rows")));
  await page.screenshot({ path: out + "/news-3-sent.png", fullPage: true });
  // 3. désabonnement par le lien du message
  const mail = inbox.slice(b2).find((g) => g.to === "lecteur@example.org"), txt = qp(mail.raw); assert(/Les nouveautés|Nouveaut/i.test(Buffer.from(mail.raw.match(/^Subject: =\?UTF-8\?B\?(\S+)\?=/m)[1], "base64").toString()));
  const un = txt.match(/https?:\/\/\S+unsub=\S+/)[0]; await page.goto(un); await page.click("#go"); await page.waitForFunction(() => /désabonné/.test(document.getElementById("p").textContent)); await page.screenshot({ path: out + "/news-4-unsub.png" });
  await page.goto(base + "/admin/"); await page.click('.tabs [data-t="news"]'); await page.waitForFunction(() => /Désabonné/.test(document.getElementById("nl-subs").textContent));
  assert.deepStrictEqual(errs, [], "aucune erreur JS : " + errs.join("|")); await b.close(); smtp.close(); s.close && s.close(); console.log("newsletter e2e OK"); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
