/* Compte global, de bout en bout (Chromium) : inscription, personnalisation appliquée partout, favoris et historique de la carte et de la bibliothèque, fusion des données locales à la connexion. */
const { chromium } = require("playwright"), assert = require("assert"), fs = require("fs"), os = require("os"), path = require("path"), { start } = require("../dev/server.js");
(async () => {
  const db = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "tmwa-")), "a.db"), s = await start(0, db, "mot-de-passe-test-1"), base = `http://localhost:${s.port}`, out = process.env.E2E_OUT || "/tmp/e2e"; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(), errs = [], ctx = await b.newContext({ viewport: { width: 1280, height: 860 }, locale: "fr-FR" }), page = await ctx.newPage();
  page.on("pageerror", (e) => !/buildStyle/.test(e.stack || "") && errs.push(String(e) + " @ " + page.url() + " " + (e.stack || "").split("\n").slice(1, 3).join(" "))); page.on("console", (m) => m.type() === "error" && !/404|Failed to load|ERR_|net::|tiles|nominatim|401/.test(m.text()) && errs.push(m.text()));
  const api = (p, o) => page.evaluate(async ([p, o]) => (await fetch(p, o)).json(), [p, o]);
  // 1. anonyme : bouton « Compte » dans l'en-tête, page de connexion
  await page.goto(base + "/"); await page.waitForSelector("#acct-w a"); assert(/Compte/.test(await page.textContent("#acct-w")));
  await page.goto(base + "/account/"); await page.waitForSelector(".auth"); await page.click(".auth .seg button:nth-child(2)");
  await page.fill('input[name="name"]', "Camille Durand"); await page.fill('input[name="email"]', "camille@example.org"); await page.fill('input[name="password"]', "un-mot-de-passe-solide"); await page.click('.auth button[type="submit"]');
  await page.waitForSelector(".tabs"); assert(/Camille/.test(await page.textContent(".who b")), "profil affiché"); assert(/Camille/.test(await page.textContent("#acct-w")), "widget connecté"); await page.screenshot({ path: out + "/acct-1-profil.png" });
  // 2. personnalisation : appliquée immédiatement, mémorisée côté serveur, présente dès le chargement des autres pages
  await page.click('.tabs a[href="#perso"]'); await page.waitForSelector(".pref");
  await page.click('button[aria-label="Ambre"]'); await page.waitForFunction(() => document.documentElement.dataset.accent === "amber");
  await page.click('.pref:has(> span:text-is("Taille du texte")) button:has-text("A+")'); await page.click('.pref:has(> span:text-is("Thème")) button:has-text("Clair")'); await page.click('.pref:has(> span:text-is("Contraste")) button:has-text("Élevé")');
  await page.click('.pref:has(> span:text-is("Unités")) button:has-text("Impérial")'); await page.click('.pref:has(> span:text-is("Papier")) button:has-text("A4")'); await page.click('.pref:has(> span:text-is("Échelle")) button:has-text("1:50,000")');
  await page.waitForFunction(() => document.documentElement.dataset.size === "l" && document.documentElement.dataset.theme === "light" && document.documentElement.dataset.contrast === "high"); await page.screenshot({ path: out + "/acct-2-perso.png" });
  const pr = (await api("/api/me/data")).prefs; assert(pr.accent === "amber" && pr.size === "l" && pr.theme === "light" && pr.map_units === "imperial" && pr.map_paper === "a4" && pr.map_scale === 50000, "préférences enregistrées côté serveur");
  await page.goto(base + "/library/", { waitUntil: "commit" }); await page.waitForFunction(() => document.documentElement.dataset.accent === "amber" && document.documentElement.dataset.theme === "light"); // appliqué par prefs.js, avant tout appel réseau
  // 3. bibliothèque : favori + document ouvert
  await page.waitForSelector(".res .fav"); await page.locator(".res .fav").first().click(); await page.waitForSelector('.res .fav[aria-pressed="true"]'); assert(/1/.test(await page.textContent("#minefav")), "compteur de favoris");
  const title = await page.locator(".res h3").first().textContent(); await page.screenshot({ path: out + "/acct-3-library.png" });
  assert((await api("/api/me/data")).items["lib-fav"][0].title === title, "favori de bibliothèque enregistré");
  // 4. carte : réglages par défaut du compte, favori, historique
  await page.goto(base + "/map/"); await page.waitForSelector("#favadd"); await page.waitForFunction(() => document.querySelector('#orient') && document.querySelector('[data-k="units"] .on')?.dataset.v === "imperial");
  assert.strictEqual(await page.locator("#paper .on").getAttribute("data-v"), "a4", "papier par défaut du compte"); assert.strictEqual(await page.locator("#scale .on").getAttribute("data-v"), "50000", "échelle par défaut du compte");
  await page.fill("#q", "45.1, 5.5"); await page.click("#sf .go"); await page.waitForSelector("#hist li:not(.none)", { state: "attached" }); await page.click("#histbox summary"); assert(/45\.1, 5\.5/.test(await page.textContent("#hist")), "recherche dans l'historique");
  await page.waitForTimeout(4000); await page.fill("#favname", "Vercors nord"); await page.click("#favadd"); await page.waitForSelector("#favs li:not(.none)"); assert(/Vercors nord/.test(await page.textContent("#favs")));
  await page.click('#scale button[data-v="25000"]'); await page.click("#favs .lab"); await page.waitForFunction(() => document.querySelector("#scale .on")?.dataset.v === "50000", null, { timeout: 5000 }); // la vue enregistrée rétablit ses réglages
  await page.screenshot({ path: out + "/acct-4-map.png" });
  await page.reload(); await page.waitForSelector("#favs li:not(.none)"); assert(/Vercors nord/.test(await page.textContent("#favs")), "favori retrouvé après rechargement");
  // 5. page Compte : favoris et historique listés, export, lien d'ouverture vers la carte
  await page.goto(base + "/account/#favoris"); await page.waitForSelector(".list li"); const txt = await page.textContent(".panel"); assert(/Vercors nord/.test(txt) && /45\.1, 5\.5/.test(txt) && txt.includes(title), "favoris et historique sur la page Compte");
  const href = await page.locator('.list a:has-text("Vercors nord")').getAttribute("href"); assert(/^\.\.\/map\/#s=.+&v=5\.5,45\.1,/.test(href), "lien carte : " + href); await page.screenshot({ path: out + "/acct-5-favoris.png" });
  const ex = await api("/api/me/export"); assert(ex.account.email === "camille@example.org" && ex.items["map-fav"].length === 1 && ex.prefs.accent === "amber", "export JSON");
  // 6. déconnexion : les réglages du compte ne restent pas sur l'appareil
  await page.click("#acct-w > button"); await page.click('#acct-w .pop button'); await page.waitForURL(base + "/"); await page.waitForSelector("#acct-w a"); assert.strictEqual(await page.evaluate(() => document.documentElement.dataset.accent || ""), "", "accent par défaut après déconnexion"); assert.strictEqual(await page.evaluate(() => localStorage.getItem("tmw_prefs")), null);
  // 7. sans compte : favoris locaux, fusionnés dans le compte à la connexion
  await page.goto(base + "/map/"); await page.waitForSelector("#favadd"); await page.fill("#favname", "Local avant connexion"); await page.click("#favadd"); await page.waitForSelector("#favs li:not(.none)"); assert(/saved in this browser|ce navigateur/.test(await page.textContent("#favin")), "invitation à se connecter");
  await page.goto(base + "/account/"); await page.waitForSelector(".auth"); await page.fill('input[name="email"]', "camille@example.org"); await page.fill('input[name="password"]', "un-mot-de-passe-solide"); await page.click('.auth button[type="submit"]'); await page.waitForSelector(".tabs");
  await page.waitForFunction(async () => (await (await fetch("/api/me/data")).json()).items["map-fav"].length === 2); assert.strictEqual(await page.evaluate(() => localStorage.getItem("tmw_items")), null, "stockage local vidé après fusion");
  assert.deepStrictEqual(errs, [], "aucune erreur : " + errs.join(" | ")); await b.close(); s.srv.close(); s.apiSrv.close(); s.api.db.close(); console.log("account e2e OK");
})().catch((e) => { console.error(e); process.exit(1); });
