/* Supervision et sauvegardes : instantanés SQLite cohérents (VACUUM INTO), rotation, état du serveur. Aucune dépendance. */
const fs = require("fs"), path = require("path");
const KEEP = +process.env.BACKUP_KEEP || 7, EVERY_H = +process.env.BACKUP_EVERY_H || 24, NAME = /^tactx-\d{8}-\d{6}\.db$/;
const stamp = (d = new Date()) => d.toISOString().replace(/[-:]/g, "").replace(/\..*/, "").replace("T", "-");
const dirSize = (d) => { let n = 0, c = 0; try { for (const f of fs.readdirSync(d)) { try { const s = fs.statSync(path.join(d, f)); if (s.isFile()) { n += s.size; c++; } } catch { /* ignoré */ } } } catch { /* absent */ } return { bytes: n, count: c }; };

function createSystem({ db, file, log = console.log, auto = true }) {
  const root = path.dirname(file), dir = path.join(root, "backups"), started = Date.now();
  const list = () => { try { return fs.readdirSync(dir).filter((f) => NAME.test(f)).map((f) => { const s = fs.statSync(path.join(dir, f)); return { name: f, size: s.size, at: s.mtime.toISOString() }; }).sort((a, b) => b.name.localeCompare(a.name)); } catch { return []; } };
  function backup() {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    const name = `tactx-${stamp()}.db`, dest = path.join(dir, name);
    if (fs.existsSync(dest)) return list()[0];
    db.exec(`VACUUM INTO '${dest.replace(/'/g, "''")}'`);
    for (const old of list().slice(KEEP)) { try { fs.unlinkSync(path.join(dir, old.name)); } catch { /* ignoré */ } }
    log(`[tactx-mw] sauvegarde ${name}`);
    return list().find((b) => b.name === name);
  }
  const path_ = (name) => (NAME.test(String(name)) ? path.join(dir, name) : null);
  function stats(extra = {}) {
    const one = (sql) => { try { return db.prepare(sql).get(); } catch { return {}; } };
    let disk = null; try { const s = fs.statfsSync(root); disk = { free: s.bavail * s.bsize, total: s.blocks * s.bsize }; } catch { /* non disponible */ }
    const pdfs = dirSize(path.join(root, "pdfs"));
    return {
      node: process.version, uptime_s: Math.round((Date.now() - started) / 1000),
      db: { bytes: (() => { try { return fs.statSync(file).size; } catch { return 0; } })(), notes: one("SELECT COUNT(*) n FROM notes").n || 0, messages: one("SELECT COUNT(*) n FROM messages").n || 0, unhandled: one("SELECT COUNT(*) n FROM messages WHERE handled=0").n || 0 },
      pdfs: { files: pdfs.count, bytes: pdfs.bytes, indexed: one("SELECT COUNT(*) n FROM pdfs WHERE status='done'").n || 0, failed: one("SELECT COUNT(*) n FROM pdfs WHERE status='failed'").n || 0, waiting: one("SELECT COUNT(*) n FROM pdfs WHERE status IN ('pending','processing')").n || 0, pages: one("SELECT COALESCE(SUM(pages),0) n FROM pdfs").n || 0 },
      disk, backups: list(), backup_every_h: EVERY_H, backup_keep: KEEP, ...extra,
    };
  }
  if (auto) {
    const due = () => { const l = list()[0]; return !l || Date.now() - Date.parse(l.at) > EVERY_H * 3600e3; };
    const tick = () => { try { if (due()) backup(); } catch (e) { log("[tactx-mw] échec de la sauvegarde : " + e.message); } };
    setTimeout(tick, 60e3).unref(); setInterval(tick, 3600e3).unref();
  }
  return { backup, list, stats, path: path_ };
}
module.exports = { createSystem };
