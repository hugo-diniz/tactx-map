/* Compte TACTX MW sur tout le site : session, préférences, favoris et historique (carte, bibliothèque) + widget d'en-tête.
   Connecté : tout est enregistré sur le serveur (cookie de session HttpOnly). Non connecté : favoris et historique restent dans ce navigateur (localStorage) et sont
   fusionnés dans le compte à la prochaine connexion. API publique : window.TMW (ready, user, prefs, list, add, remove, clear, setPrefs, logout, on). */
(function () {
  "use strict";
  var ROOT = new URL(".", (document.currentScript && document.currentScript.src) || location.href).href, KEY = "tmw_items", html = document.documentElement;
  var CAP = { "map-fav": 200, "map-hist": 100, "lib-fav": 300, "lib-hist": 100 }, COLORS = { olive: "#a9b36c", amber: "#d9a441", blue: "#5aa7c4", red: "#d9786a", violet: "#a78bd4", sand: "#cdbb8a" };
  var T = {
    fr: { login: "Compte", my: "Mon compte", fav: "Favoris et historique", perso: "Personnaliser", mooc: "Formation", admin: "Administration", out: "Se déconnecter", hello: "Connecté", sign: "Se connecter ou créer un compte" },
    en: { login: "Account", my: "My account", fav: "Favourites and history", perso: "Customise", mooc: "Training", admin: "Administration", out: "Sign out", hello: "Signed in", sign: "Sign in or create an account" },
  };
  var lang = function () { return /^en/i.test(html.lang || "fr") ? "en" : "fr"; };
  var S = { user: null, prefs: null }, listeners = [], mem = null;
  var fire = function (what) { listeners.slice().forEach(function (f) { try { f(what, S); } catch (e) { /* écouteur fautif ignoré */ } }); };

  var ROOT = (document.currentScript && document.currentScript.src ? document.currentScript.src.replace(/[^\/]*$/, "") : location.origin + "/");   // racine du site (fonctionne aussi sous un sous-dossier, ex. GitHub Pages)
  function http(method, path, body) {
    var o = { method: method, credentials: "same-origin", headers: {} };
    if (body !== undefined) { o.headers["content-type"] = "application/json"; o.body = JSON.stringify(body); } else if (method !== "GET") o.headers["content-type"] = "application/json";
    return fetch(ROOT + "api/" + path, o).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || "Erreur " + r.status); e.status = r.status; throw e; } return j; }); });
  }

  /* ---- stockage local (non connecté) ---- */
  function lread() { if (mem) return mem; try { mem = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { mem = {}; } return mem; }
  function lwrite() { try { localStorage.setItem(KEY, JSON.stringify(mem || {})); } catch (e) { /* stockage indisponible : la session courante reste fonctionnelle */ } }
  function sameKey(kind, o) { return kind === "lib-hist" || kind === "lib-fav" ? o.title : (o.h || "") + "|" + (o.label || "") + "|" + (o.k || ""); }
  function lput(kind, d) {
    var a = lread()[kind] || [], hist = /hist$/.test(kind), id = d.id || Math.random().toString(36).slice(2, 12), k = sameKey(kind, d);
    var it = Object.assign({}, d, { id: id, ts: Date.now() }); a = a.filter(function (x) { return x.id !== id && (!(hist || kind === "lib-fav") || sameKey(kind, x) !== k); });
    if (!hist && a.length >= CAP[kind]) throw new Error(lang() === "en" ? "Favourites limit reached." : "Limite de favoris atteinte.");
    a.unshift(it); mem[kind] = a.slice(0, CAP[kind]); lwrite(); return it;
  }

  /* ---- API ---- */
  var TMW = window.TMW = {
    user: null, prefs: null, root: ROOT,
    on: function (f) { listeners.push(f); },
    list: function (kind) { return S.user ? http("GET", "me/data").then(function (j) { return j.items[kind] || []; }) : Promise.resolve((lread()[kind] || []).slice().sort(function (a, b) { return b.ts - a.ts; })); },
    add: function (kind, data) { return S.user ? http("POST", "me/items/" + kind, { data: data }).then(function (j) { return j.item; }) : new Promise(function (ok, ko) { try { ok(lput(kind, data)); } catch (e) { ko(e); } }); },
    remove: function (kind, id) { if (S.user) return http("DELETE", "me/items/" + kind + "/" + encodeURIComponent(id)); lread(); mem[kind] = (mem[kind] || []).filter(function (x) { return x.id !== id; }); lwrite(); return Promise.resolve({}); },
    clear: function (kind) { if (S.user) return http("DELETE", "me/items/" + kind); lread(); mem[kind] = []; lwrite(); return Promise.resolve({}); },
    all: function () { return http("GET", "me/data"); },
    setPrefs: function (p) {
      if (!S.user) return Promise.reject(new Error("Non connecté."));
      return http("PUT", "me/prefs", p).then(function (j) { setPrefs(j.prefs); return j.prefs; });
    },
    resetPrefs: function () { return http("DELETE", "me/prefs").then(function (j) { setPrefs(j.prefs); return j.prefs; }); },
    refresh: function () { return load(); },
    logout: function () { return http("POST", "mooc/logout", {}).catch(function () {}).then(function () { window.tmwPrefs && window.tmwPrefs.cache(null); location.href = ROOT; }); },
    http: http,
  };
  function setPrefs(p) { S.prefs = TMW.prefs = p; if (window.tmwPrefs) { window.tmwPrefs.cache(p); window.tmwPrefs.apply(p); } if (window.tmwTheme) window.tmwTheme.sync(); build(); fire("prefs"); }

  /* à la connexion : on fusionne ce que ce navigateur avait en local, puis on le vide */
  function mergeLocal() {
    var l = lread(), has = Object.keys(CAP).some(function (k) { return (l[k] || []).length; }); if (!has) return Promise.resolve();
    return http("POST", "me/import", { items: l }).then(function () { mem = {}; try { localStorage.removeItem(KEY); } catch (e) { /* ignoré */ } }).catch(function () { /* on réessaiera à la prochaine page */ });
  }
  function load() {
    return http("GET", "me/session").then(function (j) {
      S.user = TMW.user = j.user || null; TMW.mail = !!j.mail;
      if (S.user) { setPrefs(j.prefs); return mergeLocal(); }
      S.prefs = TMW.prefs = null; if (window.tmwPrefs) { window.tmwPrefs.cache(null); window.tmwPrefs.apply({}); }
    }).catch(function () { /* hors ligne ou API absente : le site reste utilisable */ }).then(function () { build(); fire("session"); });
  }

  /* ---- widget d'en-tête ---- */
  var host = null;
  function build() {
    var hdr = document.querySelector("header .wrap") || document.querySelector("header"); if (!hdr || document.getElementById("acct")) return;   // le MOOC a son propre bouton
    var t = T[lang()], w = host || (host = document.createElement("div")); w.className = "acct-w"; w.id = "acct-w"; w.textContent = "";
    if (!w.parentNode) { var anchor = document.getElementById("theme") || document.getElementById("lang") || document.getElementById("sf"); anchor ? anchor.parentNode.insertBefore(w, anchor) : hdr.appendChild(w); }
    if (!S.user) { var a = document.createElement("a"), ic = document.createElement("span"), tx = document.createElement("span"); a.href = ROOT + "account/"; a.title = t.sign; a.setAttribute("aria-label", t.sign); ic.className = "av"; ic.textContent = "ID"; ic.setAttribute("aria-hidden", "true"); tx.className = "nm"; tx.textContent = t.login; a.append(ic, tx); w.appendChild(a); return; }
    var p = S.prefs || {}, b = document.createElement("button"), av = document.createElement("span"), nm = document.createElement("span"), pop = document.createElement("div");
    b.type = "button"; b.setAttribute("aria-haspopup", "true"); b.setAttribute("aria-expanded", "false"); av.className = "av"; av.textContent = p.glyph || "★"; av.style.background = COLORS[p.color] || COLORS.olive; av.setAttribute("aria-hidden", "true");
    nm.className = "nm"; nm.textContent = p.call || S.user.name; b.append(av, nm); pop.className = "pop"; pop.hidden = true;
    var h = document.createElement("b"); h.textContent = (p.call || S.user.name) + " · " + t.hello; pop.appendChild(h);
    [[t.my, ROOT + "account/"], [t.fav, ROOT + "account/#favoris"], [t.perso, ROOT + "account/#perso"], [t.mooc, ROOT + "mooc/#/compte"]].concat(S.user.admin ? [[t.admin, ROOT + "admin/"]] : []).forEach(function (x) { var l = document.createElement("a"); l.href = x[1]; l.textContent = x[0]; pop.appendChild(l); });
    var o = document.createElement("button"); o.type = "button"; o.textContent = t.out; o.onclick = TMW.logout; pop.appendChild(o);
    var close = function () { pop.hidden = true; b.setAttribute("aria-expanded", "false"); };
    b.onclick = function (e) { e.stopPropagation(); pop.hidden = !pop.hidden; b.setAttribute("aria-expanded", String(!pop.hidden)); };
    document.addEventListener("click", function (e) { if (!w.contains(e.target)) close(); }); w.addEventListener("keydown", function (e) { if (e.key === "Escape") { close(); b.focus(); } });
    w.append(b, pop);
  }

  /* quand l'utilisateur change le thème ou la langue avec les boutons d'en-tête, on le retient dans son compte */
  function hookControls() {
    var th = document.getElementById("theme"), lg = document.getElementById("lang");
    if (th) th.addEventListener("click", function () { setTimeout(function () { if (S.user) TMW.setPrefs({ theme: html.getAttribute("data-theme") === "light" ? "light" : "dark" }).catch(function () {}); }, 0); });
    if (lg) lg.addEventListener("change", function () { if (S.user && (lg.value === "fr" || lg.value === "en")) TMW.setPrefs({ lang: lg.value }).catch(function () {}); });
  }
  function boot() { build(); hookControls(); load(); new MutationObserver(function () { if (host) build(); }).observe(html, { attributes: true, attributeFilter: ["lang"] }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  TMW.ready = new Promise(function (ok) { var f = function (w) { if (w === "session") ok(S); }; listeners.push(f); });
})();
