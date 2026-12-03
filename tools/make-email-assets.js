#!/usr/bin/env node
/* Génère les images de la newsletter (PNG, car les clients mail n'affichent pas les SVG) : marque TACTX et illustrations au trait sur fond sombre.
   Usage : node tools/make-email-assets.js   (Playwright requis, dev uniquement) → site/brand/email/ */
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, ".."), out = path.join(root, "site", "brand", "email"); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 600, height: 375 }, deviceScaleFactor: 2 });
  await p.setContent(`<!doctype html><meta charset=utf-8><style>:root{--tx:#ebe8de;--acc:#a9b36c;--acc2:#e08a2b;--info:#4fa8c7;--mut:#9aa09a;--line:#2f3639;--field:#0e1011;--bg:#0e1011;--bg2:#1b1f21}html,body{margin:0;background:#0e1011}#c{width:600px;height:375px}</style><div id=c></div>`);
  await p.addScriptTag({ path: path.join(root, "site", "illus.js") });
  const names = await p.evaluate(() => TMW_ILL.names);
  for (const n of names) { await p.evaluate((n) => { const c = document.getElementById("c"); c.replaceChildren(TMW_ILL.make(n)); }, n); await p.locator("#c").screenshot({ path: path.join(out, "ill-" + n + ".png") }); }
  await b.close();
  const { execFileSync } = require("child_process"); execFileSync("rsvg-convert", ["-w", "160", "-h", "160", path.join(root, "site", "brand", "tactx-mark.svg"), "-o", path.join(out, "mark.png")]);
  fs.writeFileSync(path.join(out, "names.json"), JSON.stringify(names)); console.log(names.length + " illustrations + marque →", out);
})();
