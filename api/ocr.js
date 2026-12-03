/* Extraction du texte d'un PDF : couche texte (pdftotext) puis OCR (pdftoppm + tesseract) pour les pages sans texte (scans). Aucun module npm : uniquement les outils poppler et tesseract. */
const { execFile } = require("child_process"), fs = require("fs"), os = require("os"), path = require("path");
const run = (cmd, args, opt = {}) => new Promise((ok, ko) => execFile(cmd, args, { maxBuffer: 512 * 1024 * 1024, timeout: 180000, encoding: "utf8", ...opt }, (e, so, se) => (e ? ko(Object.assign(e, { stderr: se })) : ok(so))));
const LANG = /^[a-z]{3}(_[a-z]{2,4})?(\+[a-z]{3}(_[a-z]{2,4})?){0,3}$/;
const MIN_CHARS = 40;                       // une page avec moins de caractères que cela est considérée comme un scan
async function tools() { const r = {}; for (const [k, a] of [["pdftotext", ["-v"]], ["pdftoppm", ["-v"]], ["pdfinfo", ["-v"]], ["tesseract", ["--version"]]]) { try { await run(k, a, { timeout: 8000 }); r[k] = true; } catch (e) { r[k] = e.code !== "ENOENT"; } } return r; }
async function info(file) { const o = await run("pdfinfo", [file], { timeout: 30000 }); const pages = +(o.match(/^Pages:\s+(\d+)/m) || [])[1] || 0; return { pages, title: ((o.match(/^Title:\s+(.*)$/m) || [])[1] || "").trim() }; }
const clean = (s) => String(s || "").replace(/­/g, "").replace(/-\n(?=\p{Ll})/gu, "").replace(/[ \t\r\f\v]+/g, " ").replace(/\s*\n\s*/g, " ").trim();
/* extrait toutes les pages ; onProgress(fait, total) ; options : lang (ex. « fra+eng »), force (OCR de toutes les pages), maxOcr (nombre maximal de pages passées à l'OCR) */
async function extract(file, { lang = "fra+eng", force = false, maxOcr = 400, onProgress = () => {} } = {}) {
  if (!LANG.test(lang)) throw new Error("Langue d'OCR invalide.");
  const t = await tools(); if (!t.pdftotext || !t.pdfinfo) throw new Error("pdftotext / pdfinfo (poppler-utils) introuvables sur le serveur.");
  const { pages: n } = await info(file); if (!n) throw new Error("PDF illisible ou vide.");
  let raw = ""; try { raw = await run("pdftotext", ["-enc", "UTF-8", "-layout", file, "-"], { timeout: 600000 }); } catch (e) { if (!force) throw new Error("Lecture du texte impossible : " + String(e.stderr || e.message).slice(0, 200)); }
  const txt = raw.split("\f"); const out = []; let ocrDone = 0, skipped = 0, tmp = null;
  try {
    for (let i = 1; i <= n; i++) {
      let text = clean(txt[i - 1]), ocr = false;
      if ((force || text.replace(/\s/g, "").length < MIN_CHARS) && t.pdftoppm && t.tesseract) {
        if (ocrDone >= maxOcr) skipped++; else {
          tmp = tmp || fs.mkdtempSync(path.join(os.tmpdir(), "tmw-ocr-"));
          try { await run("pdftoppm", ["-r", "200", "-f", String(i), "-l", String(i), "-png", "-gray", file, path.join(tmp, "p")], { timeout: 120000 });
            const img = fs.readdirSync(tmp).find((f) => f.startsWith("p") && f.endsWith(".png"));
            if (img) { const o = clean(await run("tesseract", [path.join(tmp, img), "stdout", "-l", lang, "--psm", "3"], { timeout: 180000, env: { ...process.env, OMP_THREAD_LIMIT: "1" } })); if (o.length >= text.length) { text = o; ocr = true; } fs.rmSync(path.join(tmp, img), { force: true }); }
          } catch (e) { /* page ignorée : le reste du document reste exploitable */ }
          ocrDone++;
        }
      }
      out.push({ page: i, text, ocr }); onProgress(i, n);
    }
  } finally { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }); }
  return { pages: out, total: n, ocrPages: out.filter((p) => p.ocr).length, skipped, tools: t };
}
module.exports = { extract, tools, LANG, info };
