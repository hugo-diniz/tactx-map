/* Serveur de développement sans Docker : imite nginx (site à la racine, carte sous /map/, API sur /api/). Usage : node dev/server.js [port] — Node 22 requis. */
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os"), { createServer } = require("../api/server.js");
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
function start(port = 8080, dbFile = path.join(os.tmpdir(), "tactx-dev.db"), adminPassword = process.env.ADMIN_PASSWORD || "dev-password-123") {
  const api = createServer({ file: dbFile, adminPassword, log: console.log }); const apiSrv = api.listen(0, "127.0.0.1"), apiPort = () => apiSrv.address().port;
  const root = path.join(__dirname, "..");
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split("?")[0]);
    if (u.startsWith("/api/")) { const p = http.request({ host: "127.0.0.1", port: apiPort(), path: req.url, method: req.method, headers: { ...req.headers, "x-real-ip": req.socket.remoteAddress } }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); }); p.on("error", () => { res.writeHead(502); res.end(); }); req.pipe(p); return; }
    if (u === "/content.default.json") { res.writeHead(200, { "content-type": MIME[".json"], "cache-control": "no-cache" }); return res.end(fs.readFileSync(path.join(root, "content", "default.json"))); }
    let f = u.startsWith("/map/") || u === "/map" ? path.join(root, "web", u.replace(/^\/map\/?/, "")) : path.join(root, "site", u); if (f.endsWith(path.sep) || (fs.existsSync(f) && fs.statSync(f).isDirectory())) f = path.join(f, "index.html");
    if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
    if (u === "/map") { res.writeHead(301, { location: "/map/" }); return res.end(); }
    fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end("404"); } else { res.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream", "cache-control": "no-cache" }); res.end(d); } });
  });
  return new Promise((ok) => srv.listen(port, () => ok({ srv, api, apiSrv, port: srv.address().port })));
}
module.exports = { start };
if (require.main === module) start(+process.argv[2] || 8080).then((s) => console.log(`TACTX MW : http://localhost:${s.port}/  ·  admin : /admin/  ·  carte : /map/`));
