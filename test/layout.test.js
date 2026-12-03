global.proj4 = require("proj4"); require("../web/geo.js");
global.qrcode = require("qrcode-generator"); require("vm").runInThisContext(require("fs").readFileSync(__dirname + "/../web/logo.js", "utf8").replace(/window\./g, "globalThis.")); require("../web/layout.js"); const assert = require("assert");
const { jsPDF } = require("jspdf"), fs = require("fs");
const img = "data:image/jpeg;base64," + fs.readFileSync(__dirname + "/sample.jpg.b64", "utf8");
const p = { zone: 31, south: false, e: 398000, n: 4888000 };
const base = { p, img, id: Geo.mgrs(31, 44.14, p.e, p.n), near: "3 KM NE OF SAINT-ANTONIN-NOBLE-VAL, OCC", gamma: -0.89, decl: 2.02, declRate: 0.13,
  contLabel: "20 m", clat: 44.16, clon: 1.75, date: "2026-11-17", host: "localhost:8081", layers: "All layers shown.", qr: "http://localhost:8081/#s=abc" };
require("../web/sheets.js");
for (const paper of ["letter", "a4", "a3"]) for (const orient of ["portrait", "landscape"]) for (const [sec, lang] of [["off", "en"], ["utm", "fr"], ["ll", "en"]]) {
  const pdf = new jsPDF({ unit: "mm", format: paper, orientation: orient }), { W, H, PW, PH } = PDFLayout.frame(paper, orient);
  const pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight(); assert(Math.abs(pw - PW) < 0.2 && Math.abs(ph - PH) < 0.2, `${paper} ${orient} ${pw}x${ph} vs ${PW}x${PH}`);
  assert(orient === "portrait" ? 8 + H + 31.4 <= PH + 0.1 && 8 + W + 8 <= PW + 0.1 : 8 + W + 31.4 <= PW + 0.1 && 8 + H + 8 <= PH + 0.1, `cadre hors feuille ${paper} ${orient}`);
  PDFLayout.draw(pdf, { ...base, scale: 25000, orient, sec, paper, lang, sheet: "2 / 6" });
  fs.writeFileSync(`/tmp/lay-${paper}-${orient}-${sec}.pdf`, Buffer.from(pdf.output("arraybuffer"))); console.log(paper, orient, sec, lang, "OK");
}
assert.deepStrictEqual(PDFLayout.frame("letter", "portrait"), { W: 200, H: 240, PW: 215.9, PH: 279.4 });
// pages annexes : assemblage, outils, points de passage (sur plusieurs feuilles)
for (const lang of ["en", "fr"]) {
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });
  const items = Array.from({ length: 6 }, (_, i) => ({ id: "31T DJ " + (10 + i) + " 88", e: 398000 + (i % 3) * 5000, n: 4888000 - Math.floor(i / 3) * 6000 }));
  Sheets.overview(pdf, { lang, items, w: 5000, h: 6000, scale: 25000, date: "2026-11-17", host: "localhost", sheetNo: 1, sheetTotal: 6 });
  pdf.addPage("a4", "portrait"); Sheets.tools(pdf, { lang, scale: 25000, date: "2026-11-17", host: "localhost" });
  pdf.addPage("a4", "portrait"); const rows = Array.from({ length: 45 }, (_, i) => ({ name: "WP " + (i + 1), mgrs: Geo.mgrsFull(31, 44.1, 398123 + i * 10, 4888456, 5), lat: 44.1, lon: 1.7, page: i % 3 }));
  Sheets.waypoints(pdf, { lang, rows, date: "2026-11-17", host: "localhost", newPage: () => pdf.addPage("a4", "portrait") });
  assert.strictEqual(pdf.getNumberOfPages(), 4); fs.writeFileSync(`/tmp/sheets-${lang}.pdf`, Buffer.from(pdf.output("arraybuffer"))); console.log("feuilles annexes", lang, "OK");
}
// GPX / KML
{ const { JSDOM } = require("jsdom"), P = new JSDOM("").window.DOMParser, T = require("../web/track.js");
  const gpx = `<?xml version="1.0"?><gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1"><wpt lat="44.1" lon="1.7"><name>Cache A</name></wpt><trk><name>Boucle</name><trkseg><trkpt lat="44.1" lon="1.7"/><trkpt lat="44.11" lon="1.71"/><trkpt lat="44.12" lon="1.72"/></trkseg></trk></gpx>`;
  const g = T.parse(gpx, P); assert.strictEqual(g.features.length, 2); assert.strictEqual(g.features[0].geometry.type, "Point"); assert.strictEqual(g.features[1].properties.name, "Boucle"); assert.strictEqual(g.features[1].geometry.coordinates.length, 3);
  const kml = `<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><Placemark><name>Pt</name><Point><coordinates>1.7,44.1,0</coordinates></Point></Placemark><Placemark><name>Ch</name><LineString><coordinates>1.7,44.1,0 1.8,44.2,0</coordinates></LineString></Placemark></Document></kml>`;
  const k = T.parse(kml, P); assert.strictEqual(k.features.length, 2); assert.deepStrictEqual(T.bounds(k), [1.7, 44.1, 1.8, 44.2]);
  const r = T.waypoints(g, "START", "END"); assert.strictEqual(r.length, 3); assert.strictEqual(r[1].name, "START Boucle");
  assert.throws(() => T.parse("<html></html>", P)); assert.throws(() => T.parse("pas du xml", P)); console.log("GPX/KML OK"); }
// MGRS complet : cohérent avec l'identifiant au km et l'analyse inverse
{ const [e, n] = Geo.toUTM(1.7512, 44.1603, 31), m = Geo.mgrsFull(31, 44.1603, e, n, 5), back = Geo.parseMGRS(m.replace(/ /g, "")); assert(Math.abs(back[0] - 1.7512) < 1e-4 && Math.abs(back[1] - 44.1603) < 1e-4, m); assert.strictEqual(m.slice(0, 6), Geo.mgrs(31, 44.1603, e, n).slice(0, 5).replace(/^(\d+[A-Z])/, "$1 ").slice(0, 6)); console.log("MGRS complet OK", m); }
for (const sc of [5000, 10000, 50000, 100000, 200000, 250000]) { const pdf = new jsPDF({ unit: "mm", format: "a4" }); PDFLayout.draw(pdf, { ...base, scale: sc, orient: "portrait", paper: "a4", sec: "utm", lang: "fr" }); fs.writeFileSync(`/tmp/lay-scale-${sc}.pdf`, Buffer.from(pdf.output("arraybuffer"))); console.log("échelle", sc, "OK");
  const t = new jsPDF({ unit: "mm", format: "a4" }); Sheets.tools(t, { lang: "en", scale: sc, date: "2026-11-17", host: "x" }); }
require("../web/legend-data.js"); require("../web/legend.js");
{ const pdf = new jsPDF({ unit: "mm", format: "letter" }); Legend.legend(pdf, { date: "2026-11-17", host: "localhost" }); pdf.addPage("letter", "portrait"); Legend.printing(pdf, {}); pdf.addPage("letter", "portrait"); Legend.terrain(pdf, { date: "2026-11-17", host: "localhost" });
  fs.writeFileSync("/tmp/legend-test.pdf", Buffer.from(pdf.output("arraybuffer"))); console.log("legend OK"); }
{ const pdf = new jsPDF({ unit: "mm", format: "letter" }), o = { date: "2026-11-17", host: "localhost", lang: "fr" }; Legend.legend(pdf, o); pdf.addPage("letter", "portrait"); Legend.printing(pdf, o); pdf.addPage("letter", "portrait"); Legend.terrain(pdf, o);
  fs.writeFileSync("/tmp/legend-test-fr.pdf", Buffer.from(pdf.output("arraybuffer"))); console.log("legend FR OK"); }
