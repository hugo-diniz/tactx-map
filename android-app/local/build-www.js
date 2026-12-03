#!/usr/bin/env node
/* Assemble android-app/www : tout le site (accueil, bibliothèque, formation, compte, administration, charte), la carte TACTX MAP, et le « serveur local » (sw.js).
   Usage : node local/build-www.js   (lancé par npm run www, build-apk.sh et build-apk.bat) */
const fs = require("fs"), path = require("path"), esbuild = require("esbuild");
const root = path.join(__dirname, "..", ".."), www = path.join(__dirname, "..", "www"), here = __dirname;
const cp = (a, b) => fs.cpSync(a, b, { recursive: true, filter: (s) => !/(^|\/)(\.DS_Store|node_modules)$/.test(s) });
fs.rmSync(www, { recursive: true, force: true }); fs.mkdirSync(www, { recursive: true });
cp(path.join(root, "site"), www);
fs.rmSync(path.join(www, "stage"), { recursive: true, force: true });           // la veille de stage (page privée) n'existe pas dans l'application
cp(path.join(root, "web"), path.join(www, "map"));
fs.copyFileSync(path.join(root, "content", "default.json"), path.join(www, "content.default.json"));
const shim = (f) => path.join(here, "shims", f), stub = shim("empty.js");
esbuild.buildSync({
  entryPoints: [path.join(here, "sw-main.js")], outfile: path.join(www, "sw.js"), bundle: true, format: "iife", platform: "browser", target: "es2020", minify: true, legalComments: "none",
  loader: { ".wasm": "binary" }, inject: [shim("inject.js")], define: { __dirname: '"/app/api"', __filename: '"/app/api/x.js"', global: "globalThis" },
  alias: { "node:sqlite": shim("sqlite.js"), "node:crypto": shim("crypto.js"), crypto: shim("crypto.js"), fs: shim("fs.js"), "node:fs": shim("fs.js"), http: shim("http.js"), "node:http": shim("http.js"),
    path: require.resolve("path-browserify"), "node:path": require.resolve("path-browserify"), child_process: stub, "node:child_process": stub, os: stub, "node:os": stub, net: stub, "node:net": stub, tls: stub, "node:tls": stub, zlib: stub, "node:zlib": stub }
});
fs.copyFileSync(path.join(here, "tmw-boot.js"), path.join(www, "tmw-boot.js"));
/* chaque page charge d'abord tmw-boot.js : il installe le serveur local à la première ouverture */
let pages = 0; (function walk(d) { for (const n of fs.readdirSync(d)) { const p = path.join(d, n); if (fs.statSync(p).isDirectory()) { if (n !== "vendor") walk(p); } else if (n.endsWith(".html")) { const s = fs.readFileSync(p, "utf8"); if (!s.includes("tmw-boot.js")) { fs.writeFileSync(p, s.replace(/<head>/i, '<head>\n<script src="' + "../".repeat(path.relative(www, path.dirname(p)).split(path.sep).filter(Boolean).length) + 'tmw-boot.js"></script>')); pages++; } } } })(www);
console.log("www prêt :", pages, "pages, sw.js", Math.round(fs.statSync(path.join(www, "sw.js")).size / 1024), "Ko");
