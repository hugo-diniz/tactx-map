/* Traduction anglaise du MOOC : structure, synchronisation, correction identique, couverture de l'interface. */
"use strict";
const assert = require("assert"), fs = require("fs"), os = require("os"), path = require("path");
const { createServer } = require("../api/server.js"), { publicCourse, localize, problems } = require("../api/mooc.js");
const root = path.join(__dirname, "..");
const fr = JSON.parse(fs.readFileSync(path.join(root, "content", "mooc.json"), "utf8"));
const en = JSON.parse(fs.readFileSync(path.join(root, "content", "mooc.en.json"), "utf8"));
(async () => {
  assert.deepStrictEqual(problems(fr, en), [], "la traduction anglaise suit la structure du cours français");
  const loc = localize(fr, en);
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(root, "site", "mooc", "course.en.json"), "utf8")), JSON.parse(JSON.stringify(publicCourse(loc))), "site/mooc/course.en.json à jour (node tools/build-mooc.js)");
  /* les réponses justes et les seuils sont ceux du cours français */
  for (const m of fr.modules) { const e = loc.modules.find((x) => x.id === m.id); m.quiz.forEach((q, i) => { assert.deepStrictEqual(e.quiz[i].a, q.a, q.id + " : mêmes bonnes réponses"); assert.strictEqual(e.quiz[i].o.length, q.o.length, q.id + " : mêmes options"); }); }
  assert.deepStrictEqual(loc.exam, fr.exam);
  /* pas de français résiduel flagrant dans la traduction (accents typiques et mots outils) */
  const txt = JSON.stringify(en); assert(!/\b(vous|votre|pour les|avec le)\b/i.test(txt.replace(/"(?:id|t)":"[^"]*"/g, "")), "aucun mot outil français dans la traduction");
  /* couverture de l'interface : chaque libellé français statique de mooc.js doit avoir une traduction */
  global.document = { readyState: "loading", documentElement: {}, addEventListener() {} }; global.localStorage = { getItem: () => "en" }; global.window = {};
  global.MutationObserver = class { observe() {} }; global.document.body = null; global.document.title = ""; global.document.querySelector = () => null;
  require("../site/mooc/en.js"); const T = global.window.TMW_MOOC_EN; assert(T, "en.js chargé");
  const js = fs.readFileSync(path.join(root, "site", "mooc", "mooc.js"), "utf8"), miss = [], seen = new Set();
  const FRW = /[À-ÿ]|\b(le|la|les|des|du|vous|votre|pour|est|et|sur|cette|mot de passe|compte|examen|Valider|Corriger)\b/;
  for (const m of js.matchAll(/"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) {
    let t = m[1] != null ? m[1] : m[2]; if (!FRW.test(t) || !/[A-Za-zÀ-ÿ]{3}/.test(t) || /^[#.]|^\.\.\//.test(t) || seen.has(t)) continue; seen.add(t);
    t = t.replace(/\$\{[^}]*\}/g, "0"); const o = T.tr(t); if (o === t && /[À-ÿ]|\b(vous|votre|pour|sur|cette)\b/.test(t)) miss.push(t);
  }
  assert.deepStrictEqual(miss, [], "libellés français sans traduction dans site/mooc/en.js :\n" + miss.join("\n"));
  assert.strictEqual(T.tr("Examen réussi"), "Exam passed");
  /* API : cours anglais servi, correction indépendante de la langue */
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tmw-en-")), srv = createServer({ file: path.join(dir, "t.db"), adminPassword: "x".repeat(12), log: () => {} });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r)); const base = "http://127.0.0.1:" + srv.address().port;
  const get = async (p) => (await fetch(base + p)).json();
  const cfr = await get("/api/mooc/course"), cen = await get("/api/mooc/course?lang=en");
  assert.strictEqual(cfr.modules[0].title, fr.modules[0].title); assert.strictEqual(cen.modules[0].title, en.modules[0].title); assert.notStrictEqual(cen.modules[0].title, cfr.modules[0].title);
  const post = async (p, b) => (await fetch(base + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) })).json();
  const mid = fr.modules[0].id, ans = {}; fr.modules[0].quiz.forEach((q) => { ans[q.id] = q.a; });
  const rf = await post("/api/mooc/quiz/" + mid, { answers: ans }), re = await post("/api/mooc/quiz/" + mid, { answers: ans, lang: "en" });
  assert.strictEqual(rf.score, re.score); assert.strictEqual(re.score, re.total, "toutes bonnes réponses = 100 % aussi en anglais");
  assert(/[a-z]/.test(re.items[0].why || re.items[0].explain || "x"));
  srv.close(); srv.db.close(); fs.rmSync(dir, { recursive: true, force: true }); console.log("mooc-en OK");
})().catch((e) => { console.error("ECHEC", e); process.exit(1); });
