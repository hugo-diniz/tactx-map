/* Formulaire d'abonnement à la newsletter (page d'accueil) : n'apparaît que si le serveur a un courrier configuré. */
(function () {
  var box = document.getElementById("news"); if (!box) return;
  var D = { fr: { t: "La newsletter", p: "Les nouveautés de TACTX MW, de la formation et de la bibliothèque, quelques fois par an. Désabonnement en un clic.", e: "Votre adresse e-mail", go: "S'abonner", ok: "Merci ! Un e-mail de confirmation vient de partir : ouvrez son lien pour finaliser l'abonnement.", bad: "Abonnement impossible pour le moment. Vérifiez l'adresse et réessayez." },
    en: { t: "The newsletter", p: "News about TACTX MW, the course and the library, a few times a year. One-click unsubscribe.", e: "Your email address", go: "Subscribe", ok: "Thank you! A confirmation email is on its way: open its link to finish subscribing.", bad: "Could not subscribe right now. Check the address and try again." } };
  var lang = function () { var l; try { l = localStorage.getItem("tmw_lang"); } catch (e) { /* stockage indisponible */ } return l === "en" || l === "fr" ? l : /^en/i.test(document.documentElement.lang || "fr") ? "en" : "fr"; };
  var h = box.querySelector("h2"), p = box.querySelector("p.lede"), f = box.querySelector("form"), i = f.querySelector("input[type=email]"), b = f.querySelector("button"), m = box.querySelector(".msg");
  function tr() { var d = D[lang()]; h.textContent = d.t; p.textContent = d.p; i.placeholder = d.e; i.setAttribute("aria-label", d.e); b.textContent = d.go; }
  fetch("api/newsletter/config").then(function (r) { return r.json(); }).then(function (c) { if (c && c.enabled) { box.hidden = false; tr(); } }).catch(function () {});
  new MutationObserver(tr).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  f.onsubmit = function (e) {
    e.preventDefault(); var d = D[lang()]; b.disabled = true; m.className = "msg"; m.textContent = "";
    fetch("api/newsletter/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: i.value, lang: lang(), website: f.elements.website.value }) })
      .then(function (r) { if (!r.ok) throw 0; m.className = "msg ok"; m.textContent = d.ok; i.value = ""; }).catch(function () { m.className = "msg err"; m.textContent = d.bad; }).then(function () { b.disabled = false; });
  };
})();
