/* node:fs minimal : quelques fichiers du projet sont embarqués (cours, contenu du site) ; le reste vit en mémoire (sauvegardes, etc.). */
const B = require("./bundled.js"), store = new Map(), dirs = new Set(["/"]);
const base = (p) => String(p).split("/").pop();
const enoent = (p) => Object.assign(new Error("ENOENT: " + p), { code: "ENOENT" });
const get = (p) => (store.has(String(p)) ? store.get(String(p)) : B[base(p)] != null ? Buffer.from(B[base(p)]) : null);
const fs = {
  existsSync: (p) => get(p) != null || dirs.has(String(p)),
  readFileSync: (p, enc) => { const d = get(p); if (d == null) throw enoent(p); return enc ? Buffer.from(d).toString(typeof enc === "string" ? enc : enc.encoding) : Buffer.from(d); },
  writeFileSync: (p, d) => { store.set(String(p), Buffer.from(d)); },
  mkdirSync: (p) => { dirs.add(String(p)); }, mkdtempSync: (p) => { const d = p + Math.random().toString(36).slice(2, 8); dirs.add(d); return d; },
  readdirSync: (d) => [...store.keys()].filter((k) => k.startsWith(String(d).replace(/\/?$/, "/"))).map(base),
  statSync: (p) => { const d = get(p); if (d == null) throw enoent(p); return { size: d.length, isFile: () => true, isDirectory: () => false, mtimeMs: Date.now() }; },
  statfsSync: () => { throw enoent("statfs"); }, unlinkSync: (p) => { store.delete(String(p)); }, rmSync: (p) => { store.delete(String(p)); },
  renameSync: (a, b) => { store.set(String(b), store.get(String(a))); store.delete(String(a)); },
  copyFileSync: (a, b) => { store.set(String(b), Buffer.from(get(a))); },
  createReadStream: () => { throw new Error("flux de fichier indisponible"); }, createWriteStream: () => { throw new Error("flux de fichier indisponible"); }
};
module.exports = fs;
