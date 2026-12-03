/* Personnalisation du compte, appliquée avant l'affichage (chargé dans <head>) pour éviter tout clignotement.
   Source de vérité = le compte (serveur) ; ce script lit la copie locale « tmw_prefs » que account.js tient à jour. Sans compte : réglages par défaut du site. */
(function () {
  var r = document.documentElement, P = {};
  try { P = JSON.parse(localStorage.getItem("tmw_prefs") || "{}") || {}; } catch (e) { P = {}; }
  function apply(p) {
    p = p || {}; var set = function (k, v, d) { if (v && v !== d) r.setAttribute("data-" + k, v); else r.removeAttribute("data-" + k); };
    set("accent", p.accent, "olive"); set("size", p.size, "m"); set("font", p.font, "brand"); set("motion", p.motion, "auto"); set("contrast", p.contrast, "normal"); set("density", p.density, "comfortable");
    try {
      if (!r.hasAttribute("data-notheme") && (p.theme === "light" || p.theme === "dark")) { localStorage.setItem("tmw_theme", p.theme); r.setAttribute("data-theme", p.theme); }
      if (!r.hasAttribute("data-notheme") && p.theme === "auto") { localStorage.removeItem("tmw_theme"); r.setAttribute("data-theme", window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"); }
      if (p.lang === "fr" || p.lang === "en") { localStorage.setItem("tmw_lang", p.lang); localStorage.setItem("lang", p.lang); }
    } catch (e) { /* stockage indisponible */ }
  }
  apply(P); window.tmwPrefs = { apply: apply, cache: function (p) { try { if (p) localStorage.setItem("tmw_prefs", JSON.stringify(p)); else localStorage.removeItem("tmw_prefs"); } catch (e) { /* ignoré */ } } };
})();
