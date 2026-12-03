/* Test de bout en bout (Chromium + WebGL logiciel) : papier A4, pages, mesure, GPX, rendu PDF complet. Nécessite playwright. Usage : node test/e2e.js */
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert"), { execSync } = require("child_process");
const W = path.join(__dirname, "../web"), L0 = JSON.parse(fs.readFileSync(path.join(__dirname, "liberty.sample.json"), "utf8"));
L0.sources.openmaptiles = { type: "vector", tiles: ["https://tiles.test/{z}/{x}/{y}.pbf"], maxzoom: 14 }; delete L0.sprite; delete L0.sources.natural_earth_shaded_relief; L0.layers = L0.layers.filter((l) => l.source !== "natural_earth_shaded_relief"); const liberty = JSON.stringify(L0);
const srv = http.createServer((q, r) => { const f = path.join(W, decodeURIComponent(q.url.split("?")[0]).replace(/^\/$/, "/index.html")); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { "content-type": { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".png": "image/png" }[path.extname(f)] || "application/octet-stream" }); r.end(d); } }); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const base = `http://localhost:${srv.address().port}/`, out = process.env.E2E_OUT || "/tmp/e2e";
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), ctx = await b.newContext({ viewport: { width: 1300, height: 800 }, acceptDownloads: true, locale: "fr-FR" }), page = await ctx.newPage();
  const errs = []; page.on("pageerror", (e) => errs.push(String(e))); page.on("console", (m) => process.env.E2E_DEBUG && console.log("  [console]", m.text().slice(0, 160)));
  await page.route(/^https?:\/\/(?!localhost)/, (r) => { const u = r.request().url(); if (/openfreemap\.org\/styles\/liberty/.test(u)) r.fulfill({ contentType: "application/json", body: liberty }); else if (/nominatim/.test(u)) r.fulfill({ contentType: "application/json", body: "{}" }); else r.fulfill({ status: 404, body: "" }); });
  await page.goto(base + "#"); await page.waitForFunction(() => typeof map.getSource === "function" && map.getSource("pages"), null, { timeout: 30000 });
  assert.strictEqual(await page.evaluate(() => document.documentElement.lang), "fr", "langue du navigateur = français");
  assert(!(await page.locator("#pill").isVisible()), "pas de carré noir"); assert(!(await page.locator("#mpanel").isVisible()));
  await page.screenshot({ path: out + "/1-start.png" });
  // A4 + deux pages au 1:25K
  await page.click('#paper [data-v="a4"]'); assert(/A4/.test(await page.textContent("#dimtxt")), await page.textContent("#dimtxt"));
  const dim = await page.evaluate(() => dims()); assert(Math.abs(dim[0] - 4850) < 1 && Math.abs(dim[1] - 6425) < 1, JSON.stringify(dim));
  await page.evaluate(() => { const c = map.getCenter(), z = Geo.zoneOf(c.lng), [e, n] = Geo.toUTM(c.lng, c.lat, z), [w, h] = dims(); S.pages = [{ zone: z, south: false, e: Math.round(e / 1000) * 1000, n: Math.round(n / 1000) * 1000 }]; S.pages.push({ ...S.pages[0], e: S.pages[0].e + w }); refresh(); });
  assert.strictEqual(await page.textContent("#n"), "2");
  // mesure
  await page.click("#meas"); const box = await page.locator("#map").boundingBox();
  for (const [dx, dy] of [[-80, 40], [60, -30]]) { await page.mouse.click(box.x + box.width / 2 + dx, box.y + box.height / 2 + dy); }
  const mp = await page.textContent("#mpanel"); assert(/Total : /.test(mp) && /Gisement de grille : \d{3}°/.test(mp) && /31T/.test(mp), mp); await page.screenshot({ path: out + "/2-measure.png" }); await page.click("#mpanel button:last-child");
  // GPX
  const c = await page.evaluate(() => map.getCenter()), gpx = `<gpx xmlns="http://www.topografix.com/GPX/1/1"><wpt lat="${c.lat}" lon="${c.lng}"><name>Point A</name></wpt><trk><name>Boucle</name><trkseg><trkpt lat="${c.lat - 0.01}" lon="${c.lng - 0.01}"/><trkpt lat="${c.lat}" lon="${c.lng}"/><trkpt lat="${c.lat + 0.01}" lon="${c.lng + 0.012}"/></trkseg></trk></gpx>`;
  fs.writeFileSync(out + "/t.gpx", gpx); await page.setInputFiles("#gpxf", out + "/t.gpx"); await page.waitForFunction(() => S.gpx && !document.getElementById("gpxclr").disabled);
  assert(await page.evaluate(() => map.getLayer("gpx-line") && map.getSource("gpx")._data.features.length === 2)); await page.waitForTimeout(800); await page.screenshot({ path: out + "/3-gpx.png" });
  // PDF A4 : assemblage + 2 pages + outils + points (français, nuit, qualité brouillon)
  await page.click('#slang [data-v="fr"]'); await page.click('[data-k="qual"] [data-v="draft"]'); await page.click('[data-k="ink"] [data-v="night"]'); await page.click('label.sw:has([data-x="xtools"])');
  if (process.env.E2E_DEBUG) setInterval(async () => console.log("  msg:", await page.textContent("#msg").catch(() => "?")), 8000);
  const t0 = Date.now(); const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 240000 }), page.click("#dl")]); console.log("export 2 pages (ms) :", Date.now() - t0); const pdf = out + "/export.pdf"; await dl.saveAs(pdf);
  const info = execSync(`pdfinfo ${pdf}`).toString(); console.log(info.split("\n").filter((l) => /Pages|Page size/.test(l)).join(" | ")); assert(/Pages:\s+5/.test(info), "assemblage + 2 cartes + points + outils = 5 pages"); assert(/595\.\d+ x 842|842 x 595/.test(info) || /A4/.test(info), "format A4");
  const txt = execSync(`pdftotext -layout ${pdf} -`).toString(); assert(/ASSEMBLAGE/.test(txt) && /POINTS DE PASSAGE/.test(txt) && /Point A/.test(txt) && /OUTILS/.test(txt) && /ÉCHELLE/.test(txt), "textes français dans le PDF");
  execSync(`pdftoppm -r 50 -png ${pdf} ${out}/pdf`); console.log("progression terminée :", await page.textContent("#msg"));
  // échelles urbaine (1:5K) et stratégique (1:250K), mode nuit
  for (const sc of ["5000", "250000"]) { await page.click(`#scale [data-v="${sc}"]`); await page.evaluate(() => { const c = map.getCenter(), z = Geo.zoneOf(c.lng), [e, n] = Geo.toUTM(c.lng, c.lat, z); S.pages = [{ zone: z, south: false, e: Math.round(e / 1000) * 1000, n: Math.round(n / 1000) * 1000 }]; refresh(); });
    const [d2] = await Promise.all([page.waitForEvent("download", { timeout: 240000 }), page.click("#dl")]); await d2.saveAs(`${out}/s${sc}.pdf`); const i2 = execSync(`pdfinfo ${out}/s${sc}.pdf`).toString(); assert(/Pages:\s+[2-4]/.test(i2), i2); console.log("échelle", sc, "PDF OK"); execSync(`pdftoppm -r 45 -f 1 -l 1 -png ${out}/s${sc}.pdf ${out}/s${sc}`); }
  // Éco : même rendu sans erreur
  await page.click('[data-k="ink"] [data-v="eco"]'); await page.click('#paper [data-v="letter"]');
  assert.deepStrictEqual(errs, [], errs.join("\n")); console.log("e2e OK"); await b.close(); srv.close();
})().catch((e) => { console.error("ECHEC", e); process.exit(1); });
