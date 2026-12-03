/* Télécharge les PDF du catalogue de la bibliothèque dans site/library/files/ (copie locale, consultable hors ligne) et écrit site/library/available.json.
   Usage : npm run library:fetch   (options : --force pour retélécharger). À lancer sur une machine qui a accès à Internet, avant « docker compose up --build ». */
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const root = path.join(__dirname, ".."), out = path.join(root, "site", "library", "files"), idx = path.join(root, "site", "library", "available.json"), force = process.argv.includes("--force");
const docs = JSON.parse(fs.readFileSync(path.join(root, "content", "default.json"), "utf8")).catalog.docs; fs.mkdirSync(out, { recursive: true });
let avail = {}; try { avail = JSON.parse(fs.readFileSync(idx, "utf8")); } catch { /* premier lancement */ }
(async () => {
  let ok = 0, ko = 0;
  for (const d of docs) {
    const f = path.join(out, d.id + ".pdf"); if (!force && fs.existsSync(f) && avail[d.id]) { ok++; continue; }
    try { const r = await fetch(d.url, { redirect: "follow", headers: { "user-agent": "TACTX-MW-library/1.0 (+local mirror)" } }); if (!r.ok) throw new Error("HTTP " + r.status);
      const b = Buffer.from(await r.arrayBuffer()); if (b.subarray(0, 5).toString("latin1") !== "%PDF-" || b.length < 10000) throw new Error("le fichier reçu n'est pas un PDF");
      fs.writeFileSync(f, b); avail[d.id] = { size: b.length, sha256: crypto.createHash("sha256").update(b).digest("hex"), fetched: new Date().toISOString().slice(0, 10), source: d.url }; ok++; console.log("OK     ", d.id, Math.round(b.length / 1024) + " ko");
    } catch (e) { ko++; console.log("ÉCHEC  ", d.id, "-", e.message); }
  }
  fs.writeFileSync(idx, JSON.stringify(avail, null, 1)); console.log(`\n${ok} copie(s) locale(s), ${ko} échec(s). Index : site/library/available.json`); process.exit(ko && !ok ? 1 : 0);
})();
