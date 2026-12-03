/* Test de la bibliothèque de PDF : dépôt, extraction du texte, OCR d'un scan, recherche plein texte, publication, accès et suppression. */
const assert = require("assert"), os = require("os"), path = require("path"), fs = require("fs"), { createServer } = require("../api/server.js");
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tmwl-")), srv = createServer({ file: path.join(dir, "t.db"), adminPassword: "mot-de-passe-test-1", log: () => {} });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const J = (m, p, b, c) => fetch(base + p, { method: m, headers: { "content-type": "application/json", ...(c ? { cookie: c } : {}) }, body: b ? JSON.stringify(b) : undefined }).then(async (r) => ({ r, j: await r.json().catch(() => ({})) }));
  const up = (name, file, ck, extra = "") => fetch(`${base}/api/admin/library/upload?name=${encodeURIComponent(name)}${extra}`, { method: "POST", headers: { "content-type": "application/pdf", ...(ck ? { cookie: ck } : {}) }, body: fs.readFileSync(path.join(__dirname, "fixtures", file)) }).then(async (r) => ({ r, j: await r.json().catch(() => ({})) }));
  assert.strictEqual((await up("x.pdf", "texte.pdf")).r.status, 401, "dépôt réservé à l'administrateur");
  const ck = (await J("POST", "/api/mooc/login", { email: "admin@tactx.local", password: "mot-de-passe-test-1" })).r.headers.get("set-cookie").split(";")[0];
  const bad = await fetch(`${base}/api/admin/library/upload?name=faux`, { method: "POST", headers: { "content-type": "application/pdf", cookie: ck }, body: Buffer.from("ceci n'est pas un pdf") }); assert.strictEqual(bad.status, 400, "un fichier non PDF est refusé");
  assert.strictEqual((await fetch(`${base}/api/admin/library/upload?name=x`, { method: "POST", headers: { "content-type": "text/plain", cookie: ck }, body: "x" })).status, 415);
  const t = await up("Manuel_de_navigation.pdf", "texte.pdf", ck); assert.strictEqual(t.r.status, 201); assert.strictEqual(t.j.title, "Manuel de navigation"); assert.strictEqual(t.j.published, false);
  const s = await up("Reconnaissance scannée.pdf", "scan.pdf", ck, "&ocr_lang=fra"); assert.strictEqual(s.r.status, 201);
  await srv.library.idle();
  const all = (await J("GET", "/api/admin/library", null, ck)).j; assert(all.tools.tesseract && all.tools.pdftotext, "outils d'extraction présents (poppler, tesseract)");
  const dT = all.docs.find((d) => d.id === t.j.id), dS = all.docs.find((d) => d.id === s.j.id);
  assert.strictEqual(dT.status, "done", dT.error); assert.strictEqual(dT.pages, 2); assert.strictEqual(dT.ocr_pages, 0, "PDF texte : pas d'OCR");
  assert.strictEqual(dS.status, "done", dS.error); assert.strictEqual(dS.pages, 2); assert.strictEqual(dS.ocr_pages, 2, "scan : les 2 pages passent par l'OCR");
  /* rien de public tant que ce n'est pas publié */
  assert.strictEqual((await J("GET", "/api/library")).j.docs.length, 0); assert.strictEqual((await J("GET", "/api/library/search?q=boussole")).j.length, 0);
  assert.strictEqual((await fetch(`${base}/api/library/file/${dT.id}`)).status, 404, "fichier non publié inaccessible");
  assert.strictEqual((await fetch(`${base}/api/library/file/${dT.id}`, { headers: { cookie: ck } })).status, 200, "l'administrateur voit le fichier");
  let x = await J("PUT", `/api/admin/library/${dT.id}`, { title: "Manuel de navigation", pub: "TN-1", year: 2024, org: "Moi", theme: "orientation", tags: ["boussole", { id: "carte", label: "lecture de carte" }, "Nouvelle étiquette"], lang: "fr", desc_fr: "Mon manuel", desc_en: "My manual", licence: "Mon document", published: true }, ck); assert.strictEqual(x.r.status, 200); assert.deepStrictEqual(x.j.tags.map((t) => t.id), ["boussole", "carte", "nouvelle-etiquette"]);
  assert.strictEqual((await J("PUT", `/api/admin/library/${dS.id}`, { title: "Reconnaissance scannée", theme: "infanterie", tags: ["terrain"], published: true }, ck)).r.status, 200);
  assert.strictEqual((await J("PUT", `/api/admin/library/${dS.id}`, { title: "  " }, ck)).r.status, 400, "titre requis");
  const pub = (await J("GET", "/api/library")).j; assert.strictEqual(pub.docs.length, 2); assert.strictEqual(pub.docs[0].source, "upload"); assert.strictEqual(pub.tags["nouvelle-etiquette"], "Nouvelle étiquette");
  /* recherche plein texte : sans accents, par préfixe, texte et scan */
  let h = (await J("GET", "/api/library/search?q=" + encodeURIComponent("élévation"))).j; assert.deepStrictEqual(h.map((d) => d.id), ["u" + dT.id], "accents ignorés"); assert(/\[\[Elevation\]\]/i.test(h[0].hits[0].snippet) && h[0].hits[0].page === 1);
  h = (await J("GET", "/api/library/search?q=" + encodeURIComponent("riviere sentier"))).j; assert.deepStrictEqual(h.map((d) => d.id), ["u" + dS.id], "le texte d'un scan est retrouvé grâce à l'OCR (" + JSON.stringify(h) + ")");
  h = (await J("GET", "/api/library/search?q=" + encodeURIComponent("artillerie portee"))).j; assert.strictEqual(h.length, 1); assert.strictEqual(h[0].hits[0].page, 2, "numéro de page du passage");
  assert.strictEqual((await J("GET", "/api/library/search?q=zzzintrouvable")).j.length, 0); assert.strictEqual((await J("GET", "/api/library/search?q=%22%20OR%201")).j.length, 0, "requête hostile sans effet");
  /* fichier public, plages d'octets */
  let f = await fetch(`${base}/api/library/file/${dT.id}`); assert.strictEqual(f.status, 200); assert.strictEqual(f.headers.get("content-type"), "application/pdf"); assert.strictEqual((await f.arrayBuffer()).byteLength, fs.statSync(path.join(__dirname, "fixtures/texte.pdf")).size);
  f = await fetch(`${base}/api/library/file/${dT.id}`, { headers: { range: "bytes=0-4" } }); assert.strictEqual(f.status, 206); assert.strictEqual(await f.text(), "%PDF-");
  /* dépublication, retraitement, suppression */
  await J("PUT", `/api/admin/library/${dT.id}`, { ...x.j, tags: x.j.tags, published: false }, ck); assert.strictEqual((await J("GET", "/api/library/search?q=boussole")).j.length, 0, "dépublié : introuvable");
  x = await J("POST", `/api/admin/library/${dS.id}/reprocess`, { ocr_lang: "fra", force_ocr: true }, ck); assert.strictEqual(x.r.status, 200); await srv.library.idle(); assert.strictEqual((await J("GET", "/api/admin/library", null, ck)).j.docs.find((d) => d.id === dS.id).status, "done");
  assert.strictEqual((await J("DELETE", `/api/admin/library/${dS.id}`, null, ck)).r.status, 200); assert.strictEqual((await J("GET", "/api/library/search?q=riviere")).j.length, 0); assert(!fs.existsSync(path.join(dir, "pdfs", dS.id + ".pdf")), "fichier supprimé du disque"); assert.strictEqual((await J("DELETE", `/api/admin/library/${dS.id}`, null, ck)).r.status, 404);
  srv.close(); srv.db.close(); fs.rmSync(dir, { recursive: true, force: true }); console.log("library OK");
})().catch((e) => { console.error("ECHEC", e); process.exit(1); });
