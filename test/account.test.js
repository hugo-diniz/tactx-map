/* Compte global : préférences validées, favoris et historique (carte, bibliothèque), import, export, suppression. */
const assert = require("assert"), fs = require("fs"), os = require("os"), path = require("path");
const { createServer } = require("../api/server.js");
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "acct-")), srv = createServer({ file: path.join(dir, "t.db"), adminPassword: "admin-password-123", log() {}, ocr: false });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const J = (m, p, b, c) => fetch(base + p, { method: m, headers: { "content-type": "application/json", ...(c ? { cookie: c } : {}) }, body: b && m !== "GET" ? JSON.stringify(b) : undefined }).then(async (r) => ({ r, j: await r.json().catch(() => null) }));
  // anonyme : session vide (pas d'erreur), le reste refusé
  assert.deepStrictEqual((await J("GET", "/api/me/session")).j, { user: null, mail: false });
  for (const [m, p] of [["GET", "/api/me/data"], ["PUT", "/api/me/prefs"], ["POST", "/api/me/items/map-fav"]]) assert.strictEqual((await J(m, p, {})).r.status, 401, p);
  const reg = await J("POST", "/api/mooc/register", { email: "bob@example.org", name: "Bob", password: "un-mot-de-passe-solide" }), c = reg.r.headers.get("set-cookie").split(";")[0];
  let x = await J("GET", "/api/me/session", null, c); assert.strictEqual(x.j.user.name, "Bob"); assert.strictEqual(x.j.prefs.theme, "auto"); assert.strictEqual(x.j.prefs.accent, "olive");
  // préférences : liste blanche, valeurs invalides ignorées, fusion
  x = await J("PUT", "/api/me/prefs", { theme: "dark", accent: "<script>", size: "xl", call: "  Alpha\n<b>6 ", map_scale: 50000, map_units: "imperial", hack: 1, motion: "oops" }, c);
  assert.strictEqual(x.r.status, 200); assert(x.j.prefs.theme === "dark" && x.j.prefs.accent === "olive" && x.j.prefs.size === "xl" && x.j.prefs.motion === "auto" && x.j.prefs.map_scale === 50000 && x.j.prefs.map_units === "imperial" && !("hack" in x.j.prefs));
  assert(!/[\n]/.test(x.j.prefs.call) && x.j.prefs.call.length <= 24);
  x = await J("PUT", "/api/me/prefs", { accent: "amber" }, c); assert(x.j.prefs.accent === "amber" && x.j.prefs.theme === "dark", "fusion partielle");
  x = await J("PUT", "/api/me/prefs", { map_scale: 12345 }, c); assert.strictEqual(x.j.prefs.map_scale, 0, "échelle inconnue ramenée à 0");
  // favoris de carte
  const hs = "#s=" + Buffer.from(JSON.stringify({ scale: 25000, p: [] })).toString("base64");
  x = await J("POST", "/api/me/items/map-fav", { id: "f1", data: { name: "Vercors <i>nord</i>", h: hs, c: [5.5, 45.1], z: 12.4, note: "bivouac" } }, c); assert.strictEqual(x.r.status, 201); assert.strictEqual(x.j.item.id, "f1"); assert.strictEqual(x.j.item.label, "Vercors <i>nord</i>".replace(/\s+/g, " "));
  assert.strictEqual((await J("POST", "/api/me/items/map-fav", { data: { name: "x", h: "javascript:alert(1)" } }, c)).r.status, 400, "lien non carte refusé");
  assert.strictEqual((await J("POST", "/api/me/items/map-fav", { data: { name: "", c: [1, 1] } }, c)).r.status, 400, "nom requis");
  assert.strictEqual((await J("POST", "/api/me/items/nimporte", { data: {} }, c)).r.status, 404);
  await J("POST", "/api/me/items/map-fav", { id: "f1", data: { name: "Vercors renommé", c: [5.5, 45.1] } }, c);
  x = await J("GET", "/api/me/data", null, c); assert(x.j.items["map-fav"].length === 1 && x.j.items["map-fav"][0].label === "Vercors renommé", "upsert");
  // historique : dédoublonné et plafonné
  for (let i = 0; i < 130; i++) await J("POST", "/api/me/items/map-hist", { data: { label: "Lieu " + (i % 120), k: "search", c: [i % 90, 10] } }, c);
  await J("POST", "/api/me/items/map-hist", { data: { label: "Lieu 5", k: "search", c: [5, 10] } }, c);
  x = await J("GET", "/api/me/data", null, c); const h = x.j.items["map-hist"]; assert(h.length <= 100, "plafond 100"); assert.strictEqual(new Set(h.map((i) => i.label + i.k + (i.h || ""))).size, h.length, "sans doublon"); assert.strictEqual(h[0].label, "Lieu 5", "le plus récent en premier");
  // bibliothèque
  await J("POST", "/api/me/items/lib-fav", { data: { title: "FM 3-25.26" } }, c); const dup = await J("POST", "/api/me/items/lib-fav", { data: { title: "FM 3-25.26" } }, c);
  x = await J("GET", "/api/me/data", null, c); assert.strictEqual(x.j.items["lib-fav"].length, 1, "pas de favori en double"); assert(dup.j.item.id === x.j.items["lib-fav"][0].id);
  // import à la connexion : fusion sans écraser
  x = await J("POST", "/api/me/import", { prefs: { theme: "light" }, items: { "map-fav": [{ id: "f1", label: "ÉCRASE ?", c: [1, 1] }, { id: "loc1", label: "Local", c: [2, 48], z: 9 }, { id: "bad", label: "", c: [0, 0] }], "lib-fav": [{ id: "z", title: "Autre doc" }] } }, c);
  assert.strictEqual(x.j.added, 2); assert.strictEqual(x.j.prefs.theme, "dark", "préférences existantes conservées"); assert(x.j.items["map-fav"].find((i) => i.id === "f1").label === "Vercors renommé");
  // suppression d'un élément / vidage
  assert.strictEqual((await J("DELETE", "/api/me/items/map-fav/loc1", null, c)).j.removed, 1); assert((await J("DELETE", "/api/me/items/map-hist", null, c)).j.removed > 0);
  assert.strictEqual((await J("GET", "/api/me/data", null, c)).j.items["map-hist"].length, 0);
  // isolation entre comptes
  const r2 = await J("POST", "/api/mooc/register", { email: "eve@example.org", name: "Eve", password: "un-mot-de-passe-solide" }), c2 = r2.r.headers.get("set-cookie").split(";")[0];
  x = await J("GET", "/api/me/data", null, c2); assert(x.j.items["map-fav"].length === 0 && x.j.prefs.theme === "auto"); await J("DELETE", "/api/me/items/map-fav/f1", null, c2);
  assert.strictEqual((await J("GET", "/api/me/data", null, c)).j.items["map-fav"].length, 1, "l'autre compte ne peut rien supprimer");
  // export + réinitialisation
  const ex = await fetch(base + "/api/me/export", { headers: { cookie: c } }); assert(/attachment/.test(ex.headers.get("content-disposition"))); const exj = await ex.json(); assert(exj.account.email === "bob@example.org" && exj.items["map-fav"].length === 1 && !JSON.stringify(exj).includes("pw"));
  x = await J("DELETE", "/api/me/prefs", null, c); assert.strictEqual(x.j.prefs.theme, "auto");
  // suppression du compte = suppression des données
  await J("POST", "/api/mooc/account/delete", { password: "un-mot-de-passe-solide" }, c);
  assert.strictEqual(srv.db.prepare("SELECT COUNT(*) n FROM learner_items WHERE kind='map-fav' AND id='f1'").get().n, 0, "données supprimées avec le compte");
  srv.close(); srv.db.close(); fs.rmSync(dir, { recursive: true, force: true }); console.log("account OK");
})().catch((e) => { console.error(e); process.exit(1); });
