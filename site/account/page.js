/* Page « Mon compte » : connexion / création, personnalisation (appliquée sur tout le site), favoris et historique, formation, données et sécurité. */
(function () {
  "use strict";
  var TMW = window.TMW, html = document.documentElement, $ = function (id) { return document.getElementById(id); };
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  var GL = ["★", "◆", "▲", "●", "✚", "◉", "⌖", "✦", "☗", "⬢"], AC = { olive: "#a9b36c", amber: "#d9a441", blue: "#5aa7c4", red: "#d9786a", violet: "#a78bd4", sand: "#cdbb8a" };
  var X = {
    fr: {
      crumb: "Mon compte", title: "Mon compte", lead: "Un seul compte pour tout le site : vos réglages, vos favoris et votre historique vous suivent sur la carte, la bibliothèque et la formation, sur tous vos appareils.",
      lead_out: "Créez un compte pour retrouver partout vos réglages, vos favoris de carte, votre historique et votre progression. Aucun e-mail n'est envoyé ; seul un mot de passe protège le compte.",
      t_profil: "Profil", t_perso: "Personnalisation", t_favoris: "Favoris et historique", t_formation: "Formation", t_securite: "Données et sécurité",
      login: "Connexion", signup: "Créer un compte", email: "E-mail", name: "Nom affiché (aussi sur l'attestation)", pass: "Mot de passe", pass_new: "Mot de passe (10 caractères minimum)", go_login: "Se connecter", go_signup: "Créer mon compte",
      nl_t: "Newsletter", nl_l: "Recevoir la newsletter TACTX MW par e-mail (nouveautés, formation, bibliothèque)", nl_pending: "Un e-mail de confirmation vous a été envoyé : ouvrez le lien qu'il contient pour finaliser l'abonnement.", nl_on: "Vous êtes abonné(e).", nl_off: "Vous n'êtes pas abonné(e).", nl_err: "Action impossible pour le moment.", local: "Vos favoris et votre historique enregistrés dans ce navigateur seront ajoutés à votre compte à la connexion.", forgot: "Mot de passe oublié ?", unv: "Adresse e-mail non confirmée", unv_t: "Un lien de confirmation a été envoyé à votre adresse ; il est nécessaire pour passer l'examen de la formation.", resend: "Renvoyer le lien", resent: "Lien renvoyé : vérifiez votre boîte de réception.",
      hello: "Connecté", since: "Membre depuis le", identity: "Identité", call: "Indicatif (facultatif, affiché à la place du nom)", save: "Enregistrer", saved: "Enregistré.", avatar: "Avatar", glyph: "Symbole", colour: "Couleur",
      p_theme: "Thème", p_lang: "Langue", p_accent: "Couleur d'accent", p_size: "Taille du texte", p_font: "Police", p_contrast: "Contraste", p_motion: "Animations", p_density: "Densité", p_lib: "Bibliothèque : vue par défaut",
      auto: "Auto", light: "Clair", dark: "Sombre", fr: "Français", en: "English", brand: "Charte TACTX", system: "Système", serif: "Sérif", normal: "Normal", high: "Élevé", reduce: "Réduites", comfortable: "Confortable", compact: "Compacte", list: "Liste", mind: "Mindmap",
      c_olive: "Olive", c_amber: "Ambre", c_blue: "Bleu grille", c_red: "Rouge", c_violet: "Violet", c_sand: "Sable",
      g_site: "Apparence du site", g_map: "Carte : réglages par défaut", g_map_sub: "Appliqués à l'ouverture de la carte (un lien partagé garde ses propres réglages).", dflt: "Par défaut",
      m_units: "Unités", m_paper: "Papier", m_orient: "Orientation", m_scale: "Échelle", m_labels: "Étiquettes", m_ink: "Encre", m_hill: "Ombrage", m_cont: "Courbes",
      metric: "Métrique", imperial: "Impérial", portrait: "Portrait", landscape: "Paysage", sparse: "Épars", full: "Complet", colour_ink: "Couleur", bw: "N&B", eco: "Éco", night: "Nuit", off: "Désactivé", soft: "Doux", sharp: "Net",
      reset: "Rétablir les valeurs par défaut", reset_done: "Personnalisation réinitialisée.",
      f_map: "Favoris de la carte", f_hist: "Historique de la carte", f_libf: "Favoris de la bibliothèque", f_libh: "Ouverts récemment (bibliothèque)", none: "Rien pour l'instant.", open: "Ouvrir", del: "Retirer", clear: "Tout effacer", f_hint: "Enregistrez une vue depuis la carte avec « Enregistrer cette vue » ; l'historique se remplit tout seul (recherches, PDF, impressions).",
      k_search: "Recherche", k_pdf: "PDF", k_print: "Impression", k_garmin: "Garmin", k_atak: "ATAK", pg: "page(s)",
      fo_title: "Progression de la formation", fo_mods: "modules validés", fo_lessons: "leçons lues", fo_go: "Ouvrir la formation", fo_certs: "Attestations", fo_pdf: "Télécharger le PDF", fo_none: "Pas encore d'attestation : validez les 14 modules puis passez l'examen.", fo_rev: "révoquée",
      s_export: "Vos données", s_export_t: "Téléchargez tout ce que le serveur conserve sur vous (profil, préférences, favoris, historique) au format JSON.", s_dl: "Télécharger mes données",
      s_pass: "Changer le mot de passe", s_cur: "Mot de passe actuel", s_new: "Nouveau mot de passe (10 caractères minimum)", s_done: "Mot de passe modifié ; les autres appareils sont déconnectés.",
      s_del: "Supprimer le compte", s_del_t: "Supprime définitivement le compte, les préférences, les favoris et l'historique. Les attestations déjà émises restent vérifiables, sauf si vous cochez la case.", s_certs: "Supprimer aussi mes attestations", s_conf: "Supprimer définitivement mon compte ?", s_out: "Se déconnecter",
      err: "Une erreur est survenue.",
    },
    en: {
      crumb: "My account", title: "My account", lead: "One account for the whole site: your settings, favourites and history follow you across the map, the library and the course, on all your devices.",
      lead_out: "Create an account to keep your settings, map favourites, history and progress everywhere. No e-mail is sent; the account is protected by a password only.",
      t_profil: "Profile", t_perso: "Customise", t_favoris: "Favourites and history", t_formation: "Training", t_securite: "Data and security",
      login: "Sign in", signup: "Create an account", email: "E-mail", name: "Display name (also on the certificate)", pass: "Password", pass_new: "Password (10 characters minimum)", go_login: "Sign in", go_signup: "Create my account",
      nl_t: "Newsletter", nl_l: "Receive the TACTX MW newsletter by email (news, course, library)", nl_pending: "A confirmation email has been sent: open its link to complete the subscription.", nl_on: "You are subscribed.", nl_off: "You are not subscribed.", nl_err: "Not possible right now.", local: "Favourites and history saved in this browser will be added to your account when you sign in.", forgot: "Forgot your password?", unv: "E-mail address not confirmed", unv_t: "A confirmation link was sent to your address; it is required to take the course exam.", resend: "Resend the link", resent: "Link sent: check your inbox.",
      hello: "Signed in", since: "Member since", identity: "Identity", call: "Call sign (optional, shown instead of your name)", save: "Save", saved: "Saved.", avatar: "Avatar", glyph: "Symbol", colour: "Colour",
      p_theme: "Theme", p_lang: "Language", p_accent: "Accent colour", p_size: "Text size", p_font: "Font", p_contrast: "Contrast", p_motion: "Animations", p_density: "Density", p_lib: "Library: default view",
      auto: "Auto", light: "Light", dark: "Dark", fr: "Français", en: "English", brand: "TACTX brand", system: "System", serif: "Serif", normal: "Normal", high: "High", reduce: "Reduced", comfortable: "Comfortable", compact: "Compact", list: "List", mind: "Mind map",
      c_olive: "Olive", c_amber: "Amber", c_blue: "Grid blue", c_red: "Red", c_violet: "Violet", c_sand: "Sand",
      g_site: "Site appearance", g_map: "Map: default settings", g_map_sub: "Applied when the map opens (a shared link keeps its own settings).", dflt: "Default",
      m_units: "Units", m_paper: "Paper", m_orient: "Orientation", m_scale: "Scale", m_labels: "Labels", m_ink: "Ink", m_hill: "Hillshade", m_cont: "Contours",
      metric: "Metric", imperial: "Imperial", portrait: "Portrait", landscape: "Landscape", sparse: "Sparse", full: "Full", colour_ink: "Colour", bw: "B&W", eco: "Eco", night: "Night", off: "Off", soft: "Soft", sharp: "Sharp",
      reset: "Restore defaults", reset_done: "Customisation reset.",
      f_map: "Map favourites", f_hist: "Map history", f_libf: "Library favourites", f_libh: "Recently opened (library)", none: "Nothing yet.", open: "Open", del: "Remove", clear: "Clear all", f_hint: "Save a view from the map with “Save this view”; history fills itself (searches, PDFs, prints).",
      k_search: "Search", k_pdf: "PDF", k_print: "Printed", k_garmin: "Garmin", k_atak: "ATAK", pg: "page(s)",
      fo_title: "Course progress", fo_mods: "modules passed", fo_lessons: "lessons read", fo_go: "Open the course", fo_certs: "Certificates", fo_pdf: "Download the PDF", fo_none: "No certificate yet: pass the 14 modules, then take the exam.", fo_rev: "revoked",
      s_export: "Your data", s_export_t: "Download everything the server keeps about you (profile, preferences, favourites, history) as JSON.", s_dl: "Download my data",
      s_pass: "Change password", s_cur: "Current password", s_new: "New password (10 characters minimum)", s_done: "Password changed; other devices are signed out.",
      s_del: "Delete account", s_del_t: "Permanently deletes the account, preferences, favourites and history. Certificates already issued stay verifiable unless you tick the box.", s_certs: "Also delete my certificates", s_conf: "Permanently delete my account?", s_out: "Sign out",
      err: "Something went wrong.",
    },
  };
  var saved = null; try { saved = localStorage.getItem("tmw_lang"); } catch (e) { /* ignoré */ }
  var lang = saved === "en" || saved === "fr" ? saved : /^en/i.test(html.lang || "fr") ? "en" : "fr", L = function (k) { return X[lang][k] != null ? X[lang][k] : k; };
  var NAV = { fr: { nav_context: "Contexte", nav_solution: "Solution", nav_history: "Histoire", nav_library: "Bibliothèque", nav_mooc: "Formation", nav_contact: "Contact", nav_open: "Ouvrir la carte →" }, en: { nav_context: "Context", nav_solution: "Solution", nav_history: "History", nav_library: "Library", nav_mooc: "Training", nav_contact: "Contact", nav_open: "Open the map →" } };
  function chrome() {
    html.lang = lang; document.querySelectorAll("[data-i]").forEach(function (e) { var v = NAV[lang][e.dataset.i]; if (v) e.textContent = v; });
    $("crumb").textContent = L("crumb"); $("title").textContent = L("title"); document.title = L("title") + " — TACTX MW"; $("lead").textContent = TMW.user ? L("lead") : L("lead_out"); if ($("lang")) $("lang").value = lang; if (window.tmwTheme) window.tmwTheme.sync();
  }
  var TABS = ["profil", "perso", "favoris", "formation", "securite"], root = $("root");
  var tab = function () { var h = location.hash.slice(1); return TABS.indexOf(h) >= 0 ? h : "profil"; };
  var note = function (t) { var m = el("p", "msg"); m.setAttribute("role", "status"); m.textContent = t || ""; return m; };
  var say = function (m, t, ok) { m.textContent = t; m.className = "msg " + (ok ? "ok" : "err"); };
  var fail = function (m, e) { say(m, e && e.message ? e.message : L("err"), false); };

  /* ---------- non connecté ---------- */
  function authView() {
    var card = el("div", "card auth"), mode = "login", seg = el("div", "seg"), form = el("form"), msg = note();
    function draw() {
      seg.replaceChildren(); [["login", L("login")], ["signup", L("signup")]].forEach(function (x) { var b = el("button", "", x[1]); b.type = "button"; b.setAttribute("aria-pressed", String(mode === x[0])); b.onclick = function () { mode = x[0]; draw(); }; seg.append(b); });
      form.replaceChildren(); var f = function (label, type, name, ac) { var l = el("label", "fld"), i = el("input"); i.type = type; i.name = name; i.required = true; i.autocomplete = ac; l.append(label, i); form.append(l); return i; };
      if (mode === "signup") f(L("name"), "text", "name", "name").maxLength = 60; f(L("email"), "email", "email", "email"); var p = f(mode === "signup" ? L("pass_new") : L("pass"), "password", "password", mode === "signup" ? "new-password" : "current-password"); if (mode === "signup") p.minLength = 10;
      var sb = el("button", "btn", mode === "signup" ? L("go_signup") : L("go_login")); sb.type = "submit"; form.append(sb, msg);
    }
    form.onsubmit = function (e) {
      e.preventDefault(); var d = {}; new FormData(form).forEach(function (v, k) { d[k] = v; }); msg.textContent = "";
      TMW.http("POST", "mooc/" + (mode === "signup" ? "register" : "login"), d).then(function () { return TMW.refresh(); }).then(render).catch(function (er) { fail(msg, er); });
    };
    var fg = el("a", "sub", L("forgot")); fg.href = "../mooc/#/oubli"; fg.hidden = !TMW.mail; card.append(el("h2", "", L("login") + " / " + L("signup")), seg, form, fg, el("p", "sub", L("local"))); draw(); root.replaceChildren(card);
  }

  /* ---------- connecté ---------- */
  function tabs() { var n = el("nav", "tabs"); n.setAttribute("aria-label", L("title")); TABS.forEach(function (t) { var a = el("a", "", L("t_" + t)); a.href = "#" + t; if (tab() === t) a.setAttribute("aria-current", "page"); n.append(a); }); return n; }
  function render() {
    chrome(); if (!TMW.user) return authView();
    var p = el("div", "panel"), v = tab(); root.replaceChildren(tabs(), p);
    ({ profil: profil, perso: perso, favoris: favoris, formation: formation, securite: securite })[v](p);
  }
  var prefs = function () { return TMW.prefs || {}; };
  function avatar(big) { var a = el("div", "avatar", prefs().glyph || "★"); a.style.background = AC[prefs().color] || AC.olive; a.setAttribute("aria-hidden", "true"); return a; }
  function profil(p) {
    var me = null, c = el("div", "card"), who = el("div", "who"), t = el("div"); t.append(el("b", "", prefs().call || TMW.user.name), el("span", "", L("hello")));
    who.append(avatar(), t); c.append(who); p.append(c);
    var id = el("div", "card"), form = el("form"), msg = note(); id.append(el("h2", "", L("identity")));
    var nm = el("input"), cl = el("input"), l1 = el("label", "fld"), l2 = el("label", "fld"); nm.type = cl.type = "text"; nm.maxLength = 60; cl.maxLength = 24; nm.value = TMW.user.name; cl.value = prefs().call || ""; l1.append(L("name"), nm); l2.append(L("call"), cl);
    var sb = el("button", "btn", L("save")); sb.type = "submit"; form.append(l1, l2, sb, msg); id.append(form); p.append(id);
    form.onsubmit = function (e) { e.preventDefault(); TMW.http("PUT", "mooc/profile", { name: nm.value }).then(function () { return TMW.setPrefs({ call: cl.value }); }).then(function () { return TMW.refresh(); }).then(function () { render(); }).catch(function (er) { fail(msg, er); }); };
    var av = el("div", "card"); av.append(el("h2", "", L("avatar")));
    av.append(group(L("glyph"), GL.map(function (g) { return [g, g, "gl"]; }), "glyph"), group(L("colour"), Object.keys(AC).map(function (k) { return [k, L("c_" + k), "sw", AC[k]]; }), "color")); p.append(av);
    if (TMW.mail) TMW.http("GET", "me/newsletter").then(function (n) {
      if (!n || !n.enabled) return; var c = el("div", "card"), lab = el("label", "fld"), cb = el("input"), nm = note(); cb.type = "checkbox"; cb.checked = n.status === "active" || n.status === "pending"; lab.append(cb, document.createTextNode(" " + L("nl_l")));
      var show = function (st) { cb.checked = st === "active" || st === "pending"; nm.textContent = L(st === "pending" ? "nl_pending" : st === "active" ? "nl_on" : "nl_off"); }; show(n.status);
      cb.onchange = function () { cb.disabled = true; TMW.http("PUT", "me/newsletter", { subscribe: cb.checked, lang: lang }).then(function (r) { show(r.status); }).catch(function () { nm.textContent = L("nl_err"); cb.checked = !cb.checked; }).then(function () { cb.disabled = false; }); };
      c.append(el("h2", "", L("nl_t")), lab, nm); p.insertBefore(c, av);
    }).catch(function () {});
    TMW.http("GET", "mooc/me").then(function (m) { me = m; if (m.mail && !m.verified) { var bn = el("div", "card danger"), rb = el("button", "btn", L("resend")), rm = note(); rb.type = "button"; rb.onclick = function () { TMW.http("POST", "mooc/verify/send", { lang: lang }).then(function () { say(rm, L("resent"), true); }).catch(function (er) { fail(rm, er); }); }; bn.append(el("h2", "", L("unv")), el("p", "sub", L("unv_t")), rb, rm); p.insertBefore(bn, p.children[1] || null); } t.lastChild.textContent = L("hello") + " · " + m.email + " · " + L("since") + " " + m.created; }).catch(function () {});
  }
  /* une rangée de boutons exclusifs enregistrée dans le compte */
  function group(label, opts, key, after) {
    var w = el("div", "pref"), s = el("div", "seg"); w.append(el("span", "", label)); s.setAttribute("role", "group"); s.setAttribute("aria-label", label);
    opts.forEach(function (o) {
      var b = el("button", o[2] || "", o[2] === "sw" ? "" : o[1]); b.type = "button"; b.setAttribute("aria-pressed", String(prefs()[key] === o[0] || (o[0] === "" && !prefs()[key]))); if (o[2] === "sw") { var i = el("i"); i.style.background = o[3]; b.append(i); b.title = b.ariaLabel = o[1]; } if (o[2] === "gl") { b.title = b.ariaLabel = o[0]; }
      b.onclick = function () { var d = {}; d[key] = key === "map_scale" ? +o[0] : o[0]; TMW.setPrefs(d).then(function () { if (key === "lang") { lang = o[0] === "auto" ? (/^fr/i.test(navigator.language || "fr") ? "fr" : "en") : o[0]; } render(); }).catch(function () {}); };
      s.append(b);
    });
    w.append(s); return w;
  }
  function perso(p) {
    var c = el("div", "card"), A = function (a, b) { return [a, L(b || a)]; }; c.append(el("h2", "", L("g_site")));
    c.append(group(L("p_theme"), [A("auto"), A("light"), A("dark")], "theme"), group(L("p_lang"), [A("auto"), A("fr"), A("en")], "lang"),
      group(L("p_accent"), Object.keys(AC).map(function (k) { return [k, L("c_" + k), "sw", AC[k]]; }), "accent"),
      group(L("p_size"), [["s", "A−"], ["m", "A"], ["l", "A+"], ["xl", "A++"]], "size"), group(L("p_font"), [A("brand"), A("system"), A("serif")], "font"),
      group(L("p_contrast"), [A("normal"), A("high")], "contrast"), group(L("p_motion"), [A("auto"), A("reduce")], "motion"), group(L("p_density"), [A("comfortable"), A("compact")], "density"), group(L("p_lib"), [A("list"), A("mind")], "lib_view"));
    var m = el("div", "card"), D = ["", L("dflt")]; m.append(el("h2", "", L("g_map")), el("p", "sub", L("g_map_sub")));
    m.append(group(L("m_units"), [D, A("metric"), A("imperial")], "map_units"), group(L("m_paper"), [D, ["letter", "US Letter"], ["a4", "A4"], ["a3", "A3"]], "map_paper"), group(L("m_orient"), [D, A("portrait"), A("landscape")], "map_orient"),
      group(L("m_scale"), [D].concat([5000, 10000, 15000, 24000, 25000, 48000, 50000, 100000, 200000, 250000].map(function (n) { return [n, "1:" + n.toLocaleString("en")]; })), "map_scale"),
      group(L("m_labels"), [D, A("sparse"), A("full")], "map_labels"), group(L("m_ink"), [D, ["colour", L("colour_ink")], A("bw"), A("eco"), A("night")], "map_ink"), group(L("m_hill"), [D, A("off"), A("soft"), A("sharp")], "map_hill"), group(L("m_cont"), [D, A("off"), A("sparse"), A("full")], "map_cont"));
    var r = el("button", "btn ghost", L("reset")), msg = note(); r.type = "button"; r.onclick = function () { TMW.resetPrefs().then(function () { var l = /^fr/i.test(navigator.language || "fr") ? "fr" : "en"; lang = l; render(); }).catch(function (e) { fail(msg, e); }); };
    p.append(c, m, el("div", "row")); p.lastChild.append(r, msg);
  }
  function favoris(p) {
    var date = function (ts) { return new Date(ts).toLocaleDateString(lang); };
    var mapLink = function (it) { var u = "../map/"; if (it.h) u += it.h; if (it.c) u += (it.h ? "&" : "#") + "v=" + it.c[0] + "," + it.c[1] + "," + (it.z || 12); return u; };
    var libLink = function (it) { return "../library/#q=" + encodeURIComponent(it.title); };
    function section(title, kind, link, meta) {
      var c = el("div", "card"), h = el("div", "row"), ul = el("ul", "list"), clr = el("button", "x", L("clear")); h.style.justifyContent = "space-between"; h.append(el("h2", "", title)); h.firstChild.style.margin = 0; clr.type = "button"; h.append(clr); c.append(h, ul); p.append(c);
      function load() { TMW.list(kind).then(function (arr) { ul.replaceChildren(); clr.hidden = !arr.length; if (!arr.length) { ul.append(el("li", "none", L("none"))); return; }
        arr.forEach(function (it) { var li = el("li"), t = el("div", "t"), a = el("a", "", it.label || it.title); a.href = link(it); t.append(a, el("small", "", meta(it))); var x = el("button", "x", L("del")); x.type = "button"; x.onclick = function () { TMW.remove(kind, it.id).then(load); }; li.append(t, x); ul.append(li); }); }); }
      clr.onclick = function () { TMW.clear(kind).then(load); }; load();
    }
    p.append(el("p", "sub", L("f_hint")));
    section(L("f_map"), "map-fav", mapLink, function (it) { return date(it.ts) + (it.pages ? " · " + it.pages + " " + L("pg") : ""); });
    section(L("f_hist"), "map-hist", mapLink, function (it) { return L("k_" + (it.k || "search")) + " · " + date(it.ts) + (it.pages ? " · " + it.pages + " " + L("pg") : ""); });
    section(L("f_libf"), "lib-fav", libLink, function (it) { return date(it.ts); });
    section(L("f_libh"), "lib-hist", libLink, function (it) { return date(it.ts); });
  }
  function formation(p) {
    var c = el("div", "card"); c.append(el("h2", "", L("fo_title"))); p.append(c);
    Promise.all([TMW.http("GET", "mooc/me"), fetch("../mooc/course.json").then(function (r) { return r.json(); })]).then(function (r) {
      var me = r[0], co = r[1], mods = co.modules || [], passed = mods.filter(function (m) { return me.progress.quiz[m.id] && me.progress.quiz[m.id].pass; }).length, total = mods.reduce(function (n, m) { return n + m.lessons.length; }, 0), read = Object.keys(me.progress.read).length;
      var bar = function (n, d) { var b = el("div", "bar"), i = el("i"); i.style.width = Math.round(100 * n / Math.max(1, d)) + "%"; b.append(i); return b; };
      c.append(el("p", "sub", passed + " / " + mods.length + " " + L("fo_mods")), bar(passed, mods.length), el("p", "sub", read + " / " + total + " " + L("fo_lessons")), bar(read, total));
      var go = el("a", "btn", L("fo_go")); go.href = "../mooc/"; c.append(go);
      var k = el("div", "card"); k.append(el("h2", "", L("fo_certs"))); if (!me.certs.length) k.append(el("p", "sub", L("fo_none")));
      else { var ul = el("ul", "list"); me.certs.forEach(function (ce) { var li = el("li"), t = el("div", "t"), a = el("a", "", ce.id + (ce.mention ? " ★" : "")); a.href = "../mooc/#/attestation/" + ce.id; t.append(a, el("small", "", ce.date + " · " + Math.round(ce.pct * 100) + " %" + (ce.revoked ? " · " + L("fo_rev") : ""))); li.append(t); if (!ce.revoked) { var d = el("a", "btn sm ghost", L("fo_pdf")); d.href = "../api/mooc/cert/" + ce.id + ".pdf"; li.append(d); } ul.append(li); }); k.append(ul); }
      p.append(k);
    }).catch(function () { c.append(el("p", "sub", L("err"))); });
  }
  function securite(p) {
    var e = el("div", "card"), dl = el("a", "btn ghost", L("s_dl")); dl.href = "../api/me/export"; dl.download = "tactx-mon-compte.json"; e.append(el("h2", "", L("s_export")), el("p", "sub", L("s_export_t")), dl); p.append(e);
    var c = el("div", "card"), f = el("form"), m = note(); c.append(el("h2", "", L("s_pass")));
    var mk = function (label, name, ac) { var l = el("label", "fld"), i = el("input"); i.type = "password"; i.name = name; i.required = true; i.autocomplete = ac; l.append(label, i); f.append(l); return i; }; mk(L("s_cur"), "current", "current-password"); mk(L("s_new"), "next", "new-password").minLength = 10;
    var b = el("button", "btn", L("save")); b.type = "submit"; f.append(b, m); c.append(f); p.append(c);
    f.onsubmit = function (ev) { ev.preventDefault(); var d = {}; new FormData(f).forEach(function (v, k) { d[k] = v; }); TMW.http("POST", "mooc/password", d).then(function () { f.reset(); say(m, L("s_done"), true); }).catch(function (er) { fail(m, er); }); };
    var o = el("div", "row"), so = el("button", "btn ghost", L("s_out")); so.type = "button"; so.onclick = TMW.logout; o.append(so); p.append(o);
    var z = el("div", "card danger"), g = el("form"), zm = note(); z.append(el("h2", "", L("s_del")), el("p", "sub", L("s_del_t")));
    var l = el("label", "fld"), pw = el("input"); pw.type = "password"; pw.required = true; pw.autocomplete = "current-password"; l.append(L("pass"), pw); var ck = el("label", "chk"), cb = el("input"); cb.type = "checkbox"; ck.append(cb, L("s_certs"));
    var db = el("button", "btn ghost", L("s_del")); db.type = "submit"; g.append(l, ck, db, zm); z.append(g); p.append(z);
    g.onsubmit = function (ev) { ev.preventDefault(); if (!confirm(L("s_conf"))) return; TMW.http("POST", "mooc/account/delete", { password: pw.value, with_certs: cb.checked }).then(function () { window.tmwPrefs && window.tmwPrefs.cache(null); location.href = "../"; }).catch(function (er) { fail(zm, er); }); };
  }

  window.addEventListener("hashchange", function () { if (TMW.user) render(); });
  if ($("lang")) $("lang").addEventListener("change", function (e) { lang = e.target.value === "en" ? "en" : "fr"; render(); });
  TMW.ready.then(function () { if ($("lang") && !localStorage.getItem("tmw_lang")) $("lang").value = lang; render(); });
})();
