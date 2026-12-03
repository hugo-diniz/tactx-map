/* Langues : détection, traduction de tout le texte statique de index.html, paragraphes HTML */
const { JSDOM } = require("jsdom"), fs = require("fs"), assert = require("assert");
const I = require("../web/i18n.js");
assert.strictEqual(I.t("Print"), I.get() === "fr" ? "Imprimer" : "Print");
I.set("en"); assert.strictEqual(I.t("Each page {0} × {1} km on {2}.", 5, 6, "A4"), "Each page 5 × 6 km on A4.");
I.set("fr"); assert.strictEqual(I.t("Each page {0} × {1} km on {2}.", 5, 6, "A4"), "Chaque page : 5 × 6 km sur papier A4.");
// langue par défaut d'après le navigateur
const det = (l) => { const d = Object.getOwnPropertyDescriptor(globalThis, "navigator"); Object.defineProperty(globalThis, "navigator", { value: { languages: [l], language: l }, configurable: true }); const r = I.detect(); if (d) Object.defineProperty(globalThis, "navigator", d); else delete globalThis.navigator; return r; };
assert.strictEqual(det("fr-FR"), "fr"); assert.strictEqual(det("fr"), "fr"); assert.strictEqual(det("en-US"), "en"); assert.strictEqual(det("de-DE"), "en");
// tout le texte statique de la page est traduit en français
const dom = new JSDOM(fs.readFileSync(__dirname + "/../web/index.html", "utf8").replace(/<script[^>]*><\/script>/g, "")), doc = dom.window.document;
const en = []; { I.set("en"); I.apply(doc); const w = doc.createTreeWalker(doc.body, 4); for (let n = w.nextNode(); n; n = w.nextNode()) { const v = n.nodeValue.trim(); if (v && !n.parentElement.closest("[data-ih],[data-nt],option,script")) en.push(v); } }
const same = new Set(["TACTX", "MAP", "Garmin", "ATAK", "UTM", "GO", "⌖", "2D", "3D", "Pages", "1:25K", "5 × 6 km", "1:50K", "10 × 12 km", "1:24K", "USGS", "1:48K", "1:15K", "1:5K", "← TACTX MW", "1:10K", "1:100K", "1:200K", "1:250K", "Portrait", "Imprimer", "US Letter", "A4", "A3", "EN", "FR"]);
const missing = en.filter((v) => !I.FR[v] && !same.has(v)); assert.deepStrictEqual(missing, [], "textes sans traduction : " + missing.join(" | "));
I.set("fr"); I.apply(doc); assert.strictEqual(doc.documentElement.lang, "fr"); assert(/Cliquez/.test(doc.querySelector("[data-ih=pages]").innerHTML)); assert.strictEqual(doc.querySelector("#q").placeholder, "Ville, code postal, MGRS ou lat, lon");
assert.strictEqual(doc.querySelector("#clear").textContent, "Tout effacer"); assert.strictEqual(doc.querySelector("#lang").value, "fr");
I.set("en"); I.apply(doc); assert.strictEqual(doc.querySelector("#clear").textContent, "Clear all"); assert(/Click/.test(doc.querySelector("[data-ih=pages]").innerHTML));
for (const k of Object.keys(I.HTML)) { assert(I.HTML[k].en && I.HTML[k].fr, k); }
console.log("i18n OK :", Object.keys(I.FR).length, "chaînes,", en.length, "textes statiques vérifiés");
// libellés dynamiques utilisés par l'application (couches, groupes) : tous traduits
{ require("../web/styleopts.js"); const SO = globalThis.StyleOpts || require("../web/styleopts.js"); const miss = [];
  for (const [g, items] of SO.LAYERS) { if (!I.FR[g]) miss.push(g); for (const it of items) if (!I.FR[it[1]]) miss.push(it[1]); }
  for (const k of ["Tree cover", "Flood zones", "Power lines", "Pipelines", "Buildings"]) if (!I.FR[k]) miss.push(k);
  assert.deepStrictEqual(miss, [], "couches sans traduction : " + miss.join(" | ")); }
console.log("i18n couches OK");
