/* Génère le cours public sans réponses : site/mooc/course.json (FR) et, si la traduction est complète, site/mooc/course.en.json.
   La traduction s'écrit module par module dans content/mooc.en/ (meta.json + un fichier par module : a1.json … b7.json) et est assemblée dans content/mooc.en.json.
   Usage : npm run mooc:build */
const fs = require("fs"), path = require("path"), { publicCourse, localize, problems } = require("../api/mooc.js");
const root = path.join(__dirname, ".."), src = JSON.parse(fs.readFileSync(path.join(root, "content", "mooc.json"), "utf8"));
fs.writeFileSync(path.join(root, "site", "mooc", "course.json"), JSON.stringify(publicCourse(src)));
const q = src.modules.reduce((n, m) => n + m.quiz.length, 0);
console.log(`cours FR : ${src.modules.length} modules, ${src.modules.reduce((n, m) => n + m.lessons.length, 0)} leçons, ${q} questions`);
const dir = path.join(root, "content", "mooc.en");
if (fs.existsSync(dir)) {
  const meta = JSON.parse(fs.readFileSync(path.join(dir, "meta.json"), "utf8")), modules = src.modules.map((m) => { const f = path.join(dir, m.id + ".json"); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : { id: m.id }; });
  const en = { ...meta, modules }, pr = problems(src, en), done = modules.filter((m) => m.lessons).length;
  fs.writeFileSync(path.join(root, "content", "mooc.en.json"), JSON.stringify(en));
  if (pr.length) { console.log(`traduction EN : ${done}/${src.modules.length} modules, ${pr.length} écart(s) :\n  ` + pr.slice(0, 12).join("\n  ")); process.exitCode = process.argv.includes("--strict") ? 1 : 0; }
  else { fs.writeFileSync(path.join(root, "site", "mooc", "course.en.json"), JSON.stringify(publicCourse(localize(src, en)))); console.log("traduction EN complète → site/mooc/course.en.json"); }
}
