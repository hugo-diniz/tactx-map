/* MOOC en anglais, de bout en bout (Chromium) : interface, cours, QCM, bascule de langue. */
const { chromium } = require("playwright"), assert = require("assert"), fs = require("fs"), os = require("os"), path = require("path"), { start } = require("../dev/server.js");
(async () => {
  const db = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "tmwe-")), "e.db"), s = await start(0, db, "mot-de-passe-test-1"), base = `http://localhost:${s.port}`, out = process.env.E2E_OUT || "/tmp/tmw-shots"; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(), errs = [], ctx = await b.newContext({ viewport: { width: 1200, height: 900 }, locale: "fr-FR" }), page = await ctx.newPage();
  page.on("pageerror", (e) => errs.push(String(e)));
  await page.addInitScript(() => { try { if (!localStorage.getItem("tmw_lang")) localStorage.setItem("tmw_lang", "en"); } catch (e) { /* ignoré */ } });
  await page.goto(base + "/mooc/"); await page.waitForSelector("h1");
  assert.strictEqual((await page.textContent("h1")).trim(), "Map reading and survival", "titre anglais");
  assert(/Training/.test(await page.textContent(".main-nav")) && /Open the map/.test(await page.textContent(".btn.keep")), "navigation traduite");
  assert(/Start the course/.test(await page.textContent(".cta .btn")), "bouton traduit"); assert(/Final exam and certificate/.test(await page.textContent(".exam-box")), "examen traduit");
  await page.screenshot({ path: out + "/mooc-en-home.png" });
  await page.goto(base + "/mooc/#/m/a1"); await page.waitForSelector(".lesson");
  assert(/Scale and distances/.test(await page.textContent(".lesson")), "leçon en anglais"); assert(/LESSON 1\/3/.test(await page.textContent(".lesson .tag-mgrs")), "étiquette de leçon");
  assert(/Check what you have learned/.test(await page.textContent("#quiz")), "QCM traduit"); assert(!/Corriger/.test(await page.textContent("#quiz")));
  await page.locator("#quiz fieldset").first().locator("label").first().click(); await page.click("#quiz button[type=submit]"); await page.waitForSelector(".score");
  assert(/Module|Below the pass mark/.test(await page.textContent(".score")), "résultat du QCM en anglais"); assert(/Check answers|Retake the quiz/.test(await page.textContent("#quiz")));
  await page.screenshot({ path: out + "/mooc-en-module.png", fullPage: false });
  await page.goto(base + "/mooc/#/compte"); await page.waitForSelector("form"); assert(/Create an account|Sign in/.test(await page.textContent("#app")), "compte en anglais");
  await page.goto(base + "/mooc/#/glossaire"); await page.waitForSelector(".gl"); assert(/Azimuth/.test(await page.textContent(".gl")), "glossaire anglais");
  /* bascule vers le français */
  await page.selectOption("#lang", "fr"); await page.waitForFunction(() => /Lecture de carte et survie|Glossaire/.test(document.body.textContent), null, { timeout: 5000 });
  assert(/Glossaire/.test(await page.textContent("h1")), "retour au français");
  assert(!errs.length, "erreurs JS : " + errs.join(" | ")); await b.close(); s.close && s.close(); console.log("mooc en e2e OK"); process.exit(0);
})().catch((e) => { console.error("ECHEC", e); process.exit(1); });
