/* Chargé en premier par chaque page de l'application : installe le serveur local (service worker) à la première ouverture,
   active le cache de tuiles de la carte, et branche l'impression d'Android. */
(function () {
  try { if (localStorage.getItem("offline") === null) localStorage.setItem("offline", "1"); } catch (e) { /* stockage indisponible */ }
  if (window.TactxAndroid && window.TactxAndroid.print) window.print = function () { window.TactxAndroid.print(); };
  if (!("serviceWorker" in navigator)) return;
  var sw = navigator.serviceWorker, me = document.currentScript, base = (me && me.src ? me.src : location.origin + "/tmw-boot.js").replace(/[^\/]*$/, ""), swUrl = base + "sw.js", opt = { scope: base };
  if (sw.controller) { sw.register(swUrl, opt).catch(function () {}); return; }
  var n = 0; try { n = +sessionStorage.getItem("tmw_boot") || 0; sessionStorage.setItem("tmw_boot", String(n + 1)); } catch (e) { /* ignoré */ }
  if (n > 3) return;                                                           // garde-fou : jamais de boucle de rechargement
  document.documentElement.style.visibility = "hidden";                        // la page attend que le serveur local soit prêt
  var go = function () { location.reload(); };
  sw.register(swUrl, opt).then(function () { return sw.ready; }).then(function () { if (sw.controller) go(); else sw.addEventListener("controllerchange", go); })
    .catch(function (e) { document.documentElement.style.visibility = ""; if (window.console) console.error("serveur local indisponible", e); });
})();
