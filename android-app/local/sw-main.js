/* Service worker « serveur local » : exécute le vrai code de l'API TACTX MW (api/*.js) dans l'application, sans réseau.
   - /api/*  : requêtes traitées par api/server.js ; la base SQLite (sql.js) est conservée dans IndexedDB ; les cookies de session sont simulés ici
   - /p/*    : cache des tuiles de carte (même rôle que le cache nginx du serveur) : la carte fonctionne hors ligne sur les zones déjà vues */
import initSqlJs from "sql.js/dist/sql-wasm-browser.js";
import wasmBinary from "sql.js/dist/sql-wasm-browser.wasm";
const { createServer } = require("../../api/server.js");
const BASE = new URL(self.registration.scope).pathname.replace(/\/$/, ""), rel = (p) => (BASE && p.startsWith(BASE) ? p.slice(BASE.length) : p) || "/";   // sous-dossier (GitHub Pages) ou racine
const VERSION = "tmw-local-1", TILES = "tmw-tiles-v1";

/* ---------- IndexedDB (clé/valeur) ---------- */
const idb = () => new Promise((ok, ko) => { const r = indexedDB.open("tmw-local", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const kv = async (mode, fn) => { const d = await idb(); return new Promise((ok, ko) => { const t = d.transaction("kv", mode), s = t.objectStore("kv"), q = fn(s); t.oncomplete = () => { d.close(); ok(q && q.result); }; t.onerror = () => { d.close(); ko(t.error); }; }); };
const idbGet = (k) => kv("readonly", (s) => s.get(k)), idbSet = (k, v) => kv("readwrite", (s) => s.put(v, k));

/* ---------- démarrage du serveur local (une seule fois par réveil du service worker) ---------- */
let booting = null, server = null, jar = {};
const boot = () => booting || (booting = (async () => {
  const SQL = await initSqlJs({ wasmBinary });
  globalThis.__TMW = { SQL, bytes: await idbGet("db") || null };
  jar = (await idbGet("jar")) || {};
  server = createServer({ file: "/data/tactx.db", log: () => {}, ocr: false });
  await persist();
})().catch((e) => { booting = null; throw e; }));
const persist = async () => { const t = globalThis.__TMW; if (t && t.db) await idbSet("db", t.db.export()); await idbSet("jar", jar); };

/* ---------- requête/réponse Node factices ---------- */
class FakeReq {
  constructor(method, url, headers, body) { this.method = method; this.url = url; this.headers = headers; this.socket = { remoteAddress: "127.0.0.1" }; this._b = body; this._h = {}; this._sent = false; }
  on(ev, fn) { (this._h[ev] = this._h[ev] || []).push(fn); if (ev === "end" || ev === "data") queueMicrotask(() => this._flush()); return this; }
  once(ev, fn) { return this.on(ev, fn); }
  _flush() { if (this._sent) return; this._sent = true; if (this._b.length) for (const f of this._h.data || []) f(Buffer.from(this._b)); for (const f of this._h.end || []) f(); }
  destroy() {} pipe(w) { w.write(Buffer.from(this._b)); w.end(); return w; }
}
class FakeRes {
  constructor() { this.statusCode = 200; this.headers = {}; this.chunks = []; this.headersSent = false; this.done = new Promise((ok) => { this._ok = ok; }); }
  setHeader(k, v) { this.headers[String(k).toLowerCase()] = v; } getHeader(k) { return this.headers[String(k).toLowerCase()]; }
  writeHead(c, h) { this.statusCode = c; for (const k in h || {}) this.setHeader(k, h[k]); this.headersSent = true; return this; }
  write(c) { if (c != null) this.chunks.push(Buffer.from(c)); return true; }
  end(c) { if (c != null) this.write(c); this._ok(); }
  on() { return this; } once() { return this; } destroy() { this._ok(); }
}

/* cookies : le navigateur n'accepte pas Set-Cookie d'une réponse fabriquée, on garde donc le pot de cookies ici (session d'apprenant, 30 jours) */
function absorb(setCookie) {
  for (const c of [].concat(setCookie || [])) {
    const [nv, ...attrs] = String(c).split(/;\s*/), i = nv.indexOf("="), name = nv.slice(0, i), val = nv.slice(i + 1); let exp = 0;
    for (const a of attrs) { const [k, v] = a.split("="); if (/^max-age$/i.test(k)) exp = Date.now() + 1000 * +v; else if (/^expires$/i.test(k)) exp = Date.parse(v) || 0; }
    if (!val || (attrs.some((a) => /^max-age$/i.test(a.split("=")[0])) && exp <= Date.now())) delete jar[name]; else jar[name] = { v: val, exp: exp || 0 };
  }
}
const cookieHeader = () => { const now = Date.now(), out = []; for (const k of Object.keys(jar)) { if (jar[k].exp && jar[k].exp < now) delete jar[k]; else out.push(k + "=" + jar[k].v); } return out.join("; "); };

let chain = Promise.resolve();                                                   // une requête de l'API à la fois (base unique)
async function api(request) {
  const run = async () => {
    try {
      await boot();
      const u = new URL(request.url), m = request.method, body = m === "GET" || m === "HEAD" ? new Uint8Array() : new Uint8Array(await request.arrayBuffer());
      const headers = {}; request.headers.forEach((v, k) => { headers[k.toLowerCase()] = v; }); headers.host = u.host; const ck = cookieHeader(); if (ck) headers.cookie = ck;
      const req = new FakeReq(m, rel(u.pathname) + u.search, headers, body), res = new FakeRes();
      await server.handler(req, res); await res.done;
      absorb(res.headers["set-cookie"]); delete res.headers["set-cookie"];
      if (m !== "GET" && m !== "HEAD") await persist(); else if (rel(u.pathname).startsWith("/api/me/") || rel(u.pathname).startsWith("/api/mooc/")) await idbSet("jar", jar);
      const h = new Headers(); for (const k in res.headers) h.set(k, [].concat(res.headers[k]).join(", "));
      return new Response([204, 304].includes(res.statusCode) ? null : Buffer.concat(res.chunks), { status: res.statusCode, headers: h });
    } catch (e) { return new Response(JSON.stringify({ error: "Serveur local : " + (e && e.message || e) }), { status: 500, headers: { "content-type": "application/json" } }); }
  };
  const p = chain.then(run, run); chain = p.then(() => {}, () => {}); return p;
}

/* ---------- cache des tuiles (/p/…) ---------- */
const UP = { ofm: "https://tiles.openfreemap.org/", terr: "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/", sea: "https://tiles.openseamap.org/seamark/" };
async function tiles(request) {
  const u = new URL(request.url), m = rel(u.pathname).match(/^\/p\/(ofm|terr|sea)\/(.*)$/); if (!m) return new Response("", { status: 404 });
  const cache = await caches.open(TILES), key = new Request(u.origin + u.pathname + u.search), hit = await cache.match(key), isStyle = m[1] === "ofm" && /^(styles\/|planet$)/.test(m[2]);
  if (hit && !isStyle) return hit;                                              // tuiles, polices, sprites : conservés
  try {
    const r = await fetch(UP[m[1]] + m[2] + u.search, { mode: "cors" });
    if (!r.ok) return hit || r;
    if (isStyle) { const txt = (await r.text()).split("https://tiles.openfreemap.org/").join(u.origin + BASE + "/p/ofm/"), resp = new Response(txt, { headers: { "content-type": "application/json" } }); await cache.put(key, resp.clone()); return resp; }
    await cache.put(key, r.clone()); return r;
  } catch { return hit || new Response("", { status: 504 }); }                  // hors ligne : ce qui est en cache, sinon rien
}

/* Fichiers du site (HTML, CSS, JS, images) : on les sert nous-mêmes. Laisser la requête « tomber » vers le réseau ne passe pas par le serveur de fichiers
   de Capacitor dans la WebView Android (page sans CSS) ; un fetch() fait ici, lui, y passe. Réseau d'abord, copie en cache en secours. */
const ASSETS = "tmw-assets-v1";
async function assets(request) {
  const u = new URL(request.url), target = u.origin + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname) + u.search, cache = await caches.open(ASSETS);
  try { const r = await fetch(target); if (r.ok) cache.put(target, r.clone()).catch(() => {}); return r; }
  catch { return (await cache.match(target)) || new Response("Fichier indisponible", { status: 503 }); }
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (u.origin !== self.location.origin) return;
  const p = rel(u.pathname);
  if (p.startsWith("/api/")) e.respondWith(api(e.request)); else if (p.startsWith("/p/")) e.respondWith(tiles(e.request));
  else if (e.request.method === "GET" && p !== "/sw.js") e.respondWith(assets(e.request));
});
self.addEventListener("message", (e) => { if (e.data === "version" && e.source) e.source.postMessage(VERSION); });
