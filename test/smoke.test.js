/* Test de fumée : charge index.html dans jsdom avec une carte simulée et exerce l'interface (pages, jeux par échelle, couches, partage, guides). */
const { JSDOM } = require("jsdom"), fs = require("fs"), path = require("path"), assert = require("assert");
const W = path.join(__dirname, "../web"), read = (f) => fs.readFileSync(path.join(W, f), "utf8");
const html = read("index.html").replace(/<script[^>]*src="[^"]*"[^>]*><\/script>/g, "");
const dom = new JSDOM(html, { runScripts: "outside-only", url: "http://localhost:8081/", pretendToBeVisual: true }), win = dom.window;
const liberty = JSON.parse(read("../test/liberty.sample.json".replace("../", "../")).toString ? fs.readFileSync(path.join(__dirname, "liberty.sample.json"), "utf8") : "{}");
const handlers = {}, sources = {}, errors = []; let style = null;
class Map { constructor() { this.zoom = 11; this.center = { lng: 1.72, lat: 44.14 }; Object.assign(handlers, {}); this.dragPan = { enable() {}, disable() {} }; }
  on(ev, fn) { (handlers[ev] ||= []).push(fn); } once(ev, fn) { (handlers["once:" + ev] ||= []).push(fn); }
  addControl() {} getCanvas() { return { addEventListener() {}, style: {} }; } getSource(id) { return sources[id] || null; } getCenter() { return this.center; } getZoom() { return this.zoom; }
  getBounds() { return { getWest: () => 1.62, getEast: () => 1.82, getSouth: () => 44.08, getNorth: () => 44.2 }; }
  setStyle(s) { style = s; for (const [k, v] of Object.entries(s.sources)) sources[k] = { setData(d) { this.data = d; }, data: v.data }; }
  addSource(id, def) { sources[id] = { setData(d) { this.data = d; }, data: def.data }; } addLayer() {} fire() {} easeTo() {} fitBounds() {} flyTo() {} setTerrain() {} remove() {} }
class Marker { constructor(o) { this.el = o.element; } setLngLat() { return this; } addTo() { return this; } getElement() { return this.el; } remove() {} }
win.maplibregl = { Map, Marker, NavigationControl: class {}, ScaleControl: class {}, LngLatBounds: class { extend() {} } };
win.mlcontour = { DemSource: class { setupMaplibre() {} contourProtocolUrl() { return "contour://x"; } } };
win.JSZip = class {}; win.structuredClone = structuredClone; win.fetch = async (u) => ({ json: async () => (/liberty/.test(u) ? liberty : {}) });
win.navigator.clipboard = { writeText: async () => {} }; win.prompt = () => {}; win.open = () => ({}); win.URL.createObjectURL = () => "blob:x";
win.addEventListener("error", (e) => errors.push(e.error || e.message));
const run = (f) => win.eval(fs.readFileSync(path.join(W, f), "utf8"));
for (const f of ["vendor/proj4.js", "vendor/jspdf.umd.min.js", "vendor/qrcode.js", "vendor/geomag.js", "i18n.js", "logo.js", "geo.js", "styleopts.js", "layout.js", "sheets.js", "track.js", "icons.js", "printstyle.js", "legend-data.js", "legend.js"]) run(f);
(async () => {
  run("app.js"); const $ = (id) => win.document.getElementById(id), click = (el) => el.dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
  // chargement de la carte -> style construit
  for (const fn of handlers.load || []) await fn(); await new Promise((r) => setTimeout(r, 50));
  assert(style && style.layers.length > 50, "style construit"); console.log("style:", style.layers.length, "couches ; sources:", Object.keys(style.sources).join(","));
  for (const fn of handlers["once:style.load"] || []) fn();
  // interrupteurs de couches générés
  const sw = win.document.querySelectorAll("[data-c]"); console.log("interrupteurs:", sw.length); assert.strictEqual(sw.length, 39);
  assert(win.document.querySelectorAll(".sw.na").length === 5, "5 couches non disponibles");
  // poser des pages : clic sans mouvement
  const ev = (lng, lat, shift = false) => ({ lngLat: { lng, lat }, point: { x: 10, y: 10 }, originalEvent: { shiftKey: shift } });
  const fire = (name, e) => (handlers[name] || []).forEach((fn) => fn(e));
  const clickAt = (lng, lat) => { fire("mousedown", ev(lng, lat)); fire("mouseup", ev(lng, lat)); };
  clickAt(1.72, 44.14); assert.strictEqual($("n").textContent, "1"); assert(!$("dl").disabled);
  clickAt(1.72, 44.14); assert.strictEqual($("n").textContent, "", "second clic : page retirée");
  clickAt(1.72, 44.14); clickAt(1.78, 44.14); console.log("pages:", [...$("pages").querySelectorAll("li span")].map((x) => x.textContent.trim()).join(" | "));
  assert.strictEqual($("n").textContent, "2"); assert(/About 4 s to render, 16 MB/.test($("est").textContent), $("est").textContent);
  // jeux par échelle : passer en 1:50K => 0 page + pastille « Back to your 2 pages »
  click($("scale").querySelector('[data-v="50000"]')); assert.strictEqual($("n").textContent, ""); assert(!$("pill").hidden && /Back to your 2 pages at 1:25,000/.test($("pill").textContent), $("pill").textContent);
  assert(/1:50,000 portrait: click the map to pick pages/.test($("pill").textContent));
  click($("pill").querySelector("button")); assert.strictEqual($("n").textContent, "2", "retour au jeu 1:25K"); assert($("pill").hidden);
  // paysage
  click($("orient").querySelector('[data-v="landscape"]')); assert.strictEqual($("n").textContent, ""); click($("pill").querySelector("button")); assert.strictEqual($("n").textContent, "2");
  // Maj+glisser : zone
  fire("mousedown", ev(1.60, 44.05, true)); fire("mousemove", ev(1.62, 44.07)); fire("mouseup", ev(1.62, 44.07));
  console.log("après zone:", $("n").textContent, "pages");
  // couches : désactiver, partager
  const tog = (k, v) => { const el = win.document.querySelector(`[data-c="${k}"]`); el.checked = v; el.dispatchEvent(new win.Event("change")); };
  tog("bld", false); tog("towers", false); tog("gridl", false); await new Promise((r) => setTimeout(r, 400)); assert(style.layers.find((l) => l.id === "building").layout.visibility === "none", "bâtiments masqués");
  assert(!style.layers.some((l) => l.id === "grid"), "grille masquée"); const tp = style.layers.find((l) => l.id === "tac-ic"); assert(tp && !JSON.stringify(tp.filter).includes('"tower"'), "tours retirées du filtre");
  let copied = null; win.navigator.clipboard.writeText = async (t) => { copied = t; }; click($("share")); await new Promise((r) => setTimeout(r, 20)); assert(copied && /#s=/.test(copied));
  const st = JSON.parse(Buffer.from(copied.split("#s=")[1], "base64").toString()); console.log("partage:", copied.length, "car., x =", st.x.join(","), ", pages", st.p.length); assert(st.x.includes("bld") && st.x.includes("towers"));
  // recherche
  click($("g-legend")); click($("g-print")); click($("g-terrain")); await new Promise((r) => setTimeout(r, 200));
  // téléchargement PDF avec un renderMapPx simulé impossible (WebGL) : on vérifie seulement l'échec propre du rendu
  click($("dl")); await new Promise((r) => setTimeout(r, 500)); console.log("message après Download :", $("msg").textContent.slice(0, 80));
  { const sel = $("lang"); sel.value = "fr"; sel.dispatchEvent(new win.Event("change")); await new Promise((r) => setTimeout(r, 30));
  assert.strictEqual($("clear").textContent, "Tout effacer"); assert(/Chaque page/.test($("dimtxt").textContent), $("dimtxt").textContent); assert(win.document.querySelector("#mainsw .sw span").textContent === "Couvert forestier");
  assert.strictEqual(win.document.querySelectorAll("[data-c]").length, 39, "interrupteurs reconstruits"); assert(win.document.querySelector("#more h3").textContent === "Relief");
  sel.value = "en"; sel.dispatchEvent(new win.Event("change")); await new Promise((r) => setTimeout(r, 30)); assert.strictEqual($("clear").textContent, "Clear all"); assert(win.document.querySelector("#mainsw .sw span").textContent === "Tree cover"); console.log("langue FR/EN OK"); }
console.log("erreurs non gérées :", errors.length); errors.forEach((e) => console.log(" ", e)); assert.strictEqual(errors.length, 0);
  // papier : A4 change la taille des pages (km) et crée un jeu distinct ; tailles affichées sur les boutons d'échelle
  { const before = $("dimtxt").textContent; click($("paper").querySelector('[data-v="a4"]')); const after = $("dimtxt").textContent; assert(/A4/.test(after) && after !== before, after);
    assert(/^\d+(\.\d+)? × \d+(\.\d+)? km$/.test($("scale").querySelector("small").textContent), $("scale").querySelector("small").textContent);
    click($("paper").querySelector('[data-v="letter"]')); assert(/US Letter/.test($("dimtxt").textContent)); }
  // import GPX : trace + point dans la source « gpx », bouton « Effacer » activé
  { const gpx = '<gpx xmlns="http://www.topografix.com/GPX/1/1"><wpt lat="44.1" lon="1.7"><name>A</name></wpt><trk><name>T</name><trkseg><trkpt lat="44.1" lon="1.7"/><trkpt lat="44.12" lon="1.72"/></trkseg></trk></gpx>';
    const f = { name: "t.gpx", text: async () => gpx }; const inp = $("gpxf"); Object.defineProperty(inp, "files", { value: [f], configurable: true }); inp.dispatchEvent(new win.Event("change")); await new Promise((r) => setTimeout(r, 30));
    assert(!$("gpxclr").disabled && sources.gpx.data && sources.gpx.data.features.length === 2, "trace importée"); assert(/Imported t\.gpx: 1 track\(s\), 1 point\(s\)/.test($("msg").textContent), $("msg").textContent);
    assert(style.layers.some((l) => l.id === "gpx-line"), "couche de trace dans le style"); click($("gpxclr")); assert($("gpxclr").disabled); }
  // mesure : 2 points -> distance, gisements, MGRS ; les clics ne posent plus de pages
  { const n0 = $("n").textContent; click($("meas")); assert(!$("mpanel").hidden); clickAt(1.70, 44.10); clickAt(1.73, 44.12); assert.strictEqual($("n").textContent, n0, "pas de page posée en mode mesure");
    const txt = $("mpanel").textContent; assert(/Total: \d/.test(txt) && /Grid bearing: \d{3}°/.test(txt) && /Magnetic bearing: \d{3}°/.test(txt) && /Last point: 31T/.test(txt), txt); click($("meas")); assert($("mpanel").hidden); }
  // encres, qualité, langue de la feuille
  click(win.document.querySelector('[data-k="ink"] [data-v="night"]')); click(win.document.querySelector('[data-k="qual"] [data-v="high"]')); click($("slang").querySelector('[data-v="fr"]'));
  assert(win.document.querySelector('[data-k="ink"] [data-v="night"]').classList.contains("on") && $("slang").querySelector('[data-v="fr"]').classList.contains("on"));
  console.log("smoke OK");
})().catch((e) => { console.error("ECHEC", e); process.exit(1); });
