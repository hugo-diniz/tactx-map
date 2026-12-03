/* Thème clair / sombre : suit le réglage du système tant que l'utilisateur n'a pas choisi, puis mémorise son choix (localStorage, facultatif). Chargé dans <head> pour éviter tout clignotement. */
(function () {
  var r = document.documentElement, K = "tmw_theme", mq = window.matchMedia ? matchMedia("(prefers-color-scheme: light)") : null, saved = null;
  try { saved = localStorage.getItem(K); } catch (e) { /* stockage indisponible */ }
  if (saved !== "light" && saved !== "dark") saved = null;
  var sys = function () { return mq && mq.matches ? "light" : "dark"; };
  r.setAttribute("data-theme", saved || sys());
  var L = { fr: ["Passer en mode clair", "Passer en mode sombre"], en: ["Switch to light mode", "Switch to dark mode"] };
  function sync() { var b = document.getElementById("theme"); if (!b) return; var light = r.getAttribute("data-theme") === "light", t = (L[(r.lang || "fr").slice(0, 2)] || L.fr)[light ? 1 : 0]; b.setAttribute("aria-label", t); b.title = t; b.setAttribute("aria-pressed", String(light)); }
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.getElementById("theme"); if (b) b.addEventListener("click", function () { var n = r.getAttribute("data-theme") === "light" ? "dark" : "light"; r.setAttribute("data-theme", n); saved = n; try { localStorage.setItem(K, n); } catch (e) { /* ignoré */ } sync(); });
    sync();
  });
  if (mq && mq.addEventListener) mq.addEventListener("change", function () { if (!saved) { r.setAttribute("data-theme", sys()); sync(); } });
  window.tmwTheme = { sync: sync };
})();
