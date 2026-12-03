/* Portail d'administration : connexion, notes de version, contenu des sections, messages de contact, bandeau du site, mot de passe. */
(function () {
  const $ = (id) => document.getElementById(id), { md, el } = window.TMW, api = "../api/";
  const call = async (m, p, b) => { const r = await fetch(api + p, { method: m, credentials: "same-origin", headers: m !== "GET" ? { "content-type": "application/json" } : {}, body: m !== "GET" ? JSON.stringify(b || {}) : undefined }); let j = {}; try { j = await r.json(); } catch { /* corps vide */ } if (!r.ok) { const e = new Error(j.error || "Erreur " + r.status); e.status = r.status; throw e; } return j; };
  const say = (id, t, ok) => { const n = $(id); n.textContent = t || ""; n.className = "msg " + (t ? (ok ? "ok" : "err") : ""); };
  const CAT = { new: "Nouveau", improvement: "Amélioration", fix: "Correctif", security: "Sécurité", info: "Info" };
  let notes = [], editing = null;

  function show(on) { $("login").hidden = on; $("app").hidden = !on; }

  /* ---------- système et sauvegardes ---------- */
  const fmtB = (n) => (n >= 1073741824 ? (n / 1073741824).toFixed(1) + " Go" : n >= 1048576 ? (n / 1048576).toFixed(1) + " Mo" : Math.max(1, Math.round(n / 1024)) + " Ko");
  const fmtUp = (s) => (s >= 86400 ? Math.floor(s / 86400) + " j " + Math.floor(s % 86400 / 3600) + " h" : s >= 3600 ? Math.floor(s / 3600) + " h " + Math.floor(s % 3600 / 60) + " min" : Math.max(1, Math.round(s / 60)) + " min");
  async function loadSys() {
    let r; try { r = await call("GET", "admin/system"); } catch (e) { if (!unauth(e)) say("sysmsg", e.message || "Erreur."); return; }
    const k = $("syskpi"), item = (l, v, sub) => { const d = document.createElement("div"); d.className = "kpi"; const b = document.createElement("b"); b.textContent = v; const sp = document.createElement("span"); sp.textContent = l; d.append(b, sp); if (sub) { const sm = document.createElement("small"); sm.textContent = sub; d.append(sm); } return d; };
    const tools = r.ocr_tools || {}, ok = tools.pdftotext && tools.tesseract;
    k.replaceChildren(item("Base de données", fmtB(r.db.bytes), r.db.notes + " notes · " + r.db.messages + " messages (" + r.db.unhandled + " à traiter)"), item("PDF stockés", r.pdfs.files + " · " + fmtB(r.pdfs.bytes), r.pdfs.indexed + " indexés, " + r.pdfs.pages + " pages" + (r.pdfs.failed ? ", " + r.pdfs.failed + " en échec" : "") + (r.pdfs.waiting ? ", " + r.pdfs.waiting + " en cours" : "")), item("Disque libre", r.disk ? fmtB(r.disk.free) : "—", r.disk ? "sur " + fmtB(r.disk.total) : ""), item("OCR", ok ? "Disponible" : "Incomplet", ok ? "pdftotext, tesseract" : "outils manquants : voir l'onglet Bibliothèque PDF"), item("Serveur", "Node " + r.node.replace(/^v/, ""), "démarré depuis " + fmtUp(r.uptime_s)), item("E-mails", r.mail ? "Actifs" : "Désactivés", r.mail ? r.mail.host : "SMTP_HOST et PUBLIC_URL à définir"), item("Sauvegardes", String(r.backups.length), "toutes les " + r.backup_every_h + " h, " + r.backup_keep + " conservées"));
    const tb = $("sysbks"); tb.replaceChildren(); if (!r.backups.length) { const tr = tb.insertRow(), td = tr.insertCell(); td.colSpan = 4; td.textContent = "Aucune sauvegarde pour l'instant."; }
    for (const b of r.backups) { const tr = tb.insertRow(); tr.insertCell().textContent = b.name; tr.insertCell().textContent = new Date(b.at).toLocaleString("fr-FR"); tr.insertCell().textContent = fmtB(b.size); const a = document.createElement("a"); a.textContent = "Télécharger"; a.href = "../api/admin/system/backup/" + encodeURIComponent(b.name); a.className = "btn ghost sm"; tr.insertCell().append(a); }
  }
  $("sysre").onclick = loadSys; $("sysbk").onclick = async () => { try { const b = await call("POST", "admin/system/backup"); say("sysmsg", "Sauvegarde créée : " + b.name, true); await loadSys(); } catch (e) { if (!unauth(e)) say("sysmsg", e.message || "Erreur."); } };
  $("mailform").onsubmit = async (e) => { e.preventDefault(); try { await call("POST", "admin/system/mail-test", { to: $("mailto").value, lang: "fr" }); say("sysmsg", "E-mail de test envoyé à " + $("mailto").value + ".", true); } catch (er) { if (!unauth(er)) say("sysmsg", er.message || "Erreur."); } };
  document.querySelector('.tabs [data-t="sys"]').addEventListener("click", loadSys);


  /* ---------- newsletter ---------- */
  let nlEdit = null;
  const NL_ST = { draft: "Brouillon", sending: "Envoi en cours…", sent: "Envoyée", partial: "Partielle (échecs)", interrupted: "Interrompue" };
  const SUB_ST = { active: "Actif", pending: "En attente", unsub: "Désabonné" };
  async function loadNews() {
    let r; const q = encodeURIComponent($("nl-q").value.trim()), st = $("nl-st").value; try { r = await call("GET", "admin/newsletter?q=" + q + "&status=" + st); } catch (e) { if (!unauth(e)) say("nl-msg", e.message || "Erreur."); return; }
    $("nl-off").hidden = r.enabled; ["nl-new", "nl-send", "nl-test"].forEach((id) => { $(id).disabled = !r.enabled; });
    const k = $("nl-kpi"), item = (l, v, sub) => { const d = document.createElement("div"); d.className = "kpi"; const b = document.createElement("b"); b.textContent = v; const sp = document.createElement("span"); sp.textContent = l + (sub ? " · " + sub : ""); d.append(b, sp); return d; };
    k.replaceChildren(item("Abonnés actifs", String(r.counts.active)), item("En attente de confirmation", String(r.counts.pending)), item("Désabonnés", String(r.counts.unsub)), item("Rythme d'envoi", r.per_min + " / min", r.from || "expéditeur non défini"));
    const tb = $("nl-rows"); tb.replaceChildren(); if (!r.newsletters.length) { const tr = tb.insertRow(), td = tr.insertCell(); td.colSpan = 6; td.textContent = "Aucune newsletter pour l'instant."; }
    for (const n of r.newsletters) { const tr = tb.insertRow(); tr.insertCell().textContent = (n.sent_at || n.updated_at || n.created_at).slice(0, 16).replace("T", " "); tr.insertCell().textContent = n.subject_fr || n.subject_en; tr.insertCell().textContent = { all: "Tous", fr: "FR", en: "EN" }[n.audience];
      const sc = tr.insertCell(); sc.textContent = NL_ST[n.status] || n.status; sc.className = n.status === "sent" ? "live" : n.status === "draft" ? "draft" : "";
      tr.insertCell().textContent = n.status === "draft" ? "—" : n.ok + " / " + n.total + (n.failed ? " (" + n.failed + " échec" + (n.failed > 1 ? "s" : "") + ")" : "");
      const td = tr.insertCell(), act = document.createElement("div"); act.className = "act"; td.append(act);
      const bt = (t, f) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn ghost sm"; b.textContent = t; b.onclick = f; act.append(b); };
      if (n.status === "draft") bt("Modifier", async () => { nlOpen(await call("GET", "admin/newsletter/" + n.id)); });
      if (n.status === "partial" || n.status === "interrupted") bt("Reprendre", () => nlSend(n.id));
      if (n.status === "sending") bt("Suivre", () => nlWatch(n.id));
      bt("Dupliquer", async () => { try { nlOpen(await call("POST", "admin/newsletter/" + n.id + "/duplicate", {})); await loadNews(); } catch (e) { if (!unauth(e)) say("nl-msg", e.message); } });
      if (n.status !== "sending") bt("Supprimer", async () => { if (!confirm("Supprimer cette newsletter ?")) return; try { await call("DELETE", "admin/newsletter/" + n.id, {}); await loadNews(); } catch (e) { if (!unauth(e)) say("nl-msg", e.message); } });
      if (n.failed) bt("Échecs", async () => { const d = await call("GET", "admin/newsletter/" + n.id); say("nl-msg", d.errors.map((x) => x.email + " : " + x.error).join(" · ") || "Aucun détail.", false); });
    }
    const sb = $("nl-subs"); sb.replaceChildren(); if (!r.subscribers.length) { const tr = sb.insertRow(), td = tr.insertCell(); td.colSpan = 7; td.textContent = "Aucun abonné."; }
    for (const s of r.subscribers) { const tr = sb.insertRow(); [s.email, s.name || "—", s.lang.toUpperCase(), SUB_ST[s.status] || s.status, s.source, s.created_at.slice(0, 10)].forEach((v) => (tr.insertCell().textContent = v));
      const td = tr.insertCell(), b = document.createElement("button"); b.type = "button"; b.className = "btn ghost sm"; b.textContent = "Supprimer"; b.onclick = async () => { if (!confirm("Supprimer " + s.email + " de la liste ?")) return; try { await call("DELETE", "admin/newsletter/subscribers/" + s.id, {}); await loadNews(); } catch (e) { if (!unauth(e)) say("nl-msg", e.message); } }; td.append(b); }
  }
  function nlOpen(n) { const f = $("nl-ed"); nlEdit = n && n.id || null; for (const k of ["subject_fr", "subject_en", "body_fr", "body_en", "audience", "illustration"]) f.elements[k].value = (n && n[k]) || (k === "audience" ? "all" : k === "illustration" ? "relief" : ""); f.hidden = false; $("nl-prev").hidden = true; say("nl-emsg", ""); f.scrollIntoView({ behavior: "smooth", block: "start" }); }
  const nlData = () => { const f = $("nl-ed"), o = { id: nlEdit || undefined }; for (const k of ["subject_fr", "subject_en", "body_fr", "body_en", "audience", "illustration"]) o[k] = f.elements[k].value; return o; };
  async function nlSave() { const n = await call("POST", "admin/newsletter/save", nlData()); nlEdit = n.id; return n; }
  $("nl-new").onclick = () => nlOpen(null); $("nl-cancel").onclick = () => { $("nl-ed").hidden = true; }; $("nl-re").onclick = loadNews;
  $("nl-ed").onsubmit = async (e) => { e.preventDefault(); try { await nlSave(); say("nl-emsg", "Brouillon enregistré.", true); await loadNews(); } catch (x) { if (!unauth(x)) say("nl-emsg", x.message || "Erreur."); } };
  const nlPrev = (l) => async () => { try { const d = nlData(); const r = await call("POST", "admin/newsletter/preview", { ...d, lang: l }); const fr = $("nl-prev"); fr.srcdoc = r.html; fr.hidden = false; say("nl-emsg", "Aperçu (" + l.toUpperCase() + ") — objet : " + r.subject, true); } catch (x) { if (!unauth(x)) say("nl-emsg", x.message); } };
  $("nl-pfr").onclick = nlPrev("fr"); $("nl-pen").onclick = nlPrev("en");
  $("nl-test").onclick = async () => { try { const n = await nlSave(); await call("POST", "admin/newsletter/" + n.id + "/test", { to: $("nl-to").value, lang: $("nl-tl").value }); say("nl-emsg", "Test envoyé à " + $("nl-to").value + ".", true); await loadNews(); } catch (x) { if (!unauth(x)) say("nl-emsg", x.message || "Erreur."); } };
  async function nlSend(id) {
    let c; try { c = (await call("GET", "admin/newsletter")).counts.active; } catch (x) { unauth(x); return; }
    if (!confirm("Envoyer cette newsletter à " + c + " abonné(s) actif(s) ? L'envoi ne peut pas être annulé une fois parti (il peut seulement être suspendu en arrêtant le serveur).")) return;
    try { await call("POST", "admin/newsletter/" + id + "/send", {}); say("nl-msg", "Envoi lancé.", true); nlWatch(id); } catch (x) { if (!unauth(x)) say("nl-msg", x.message || "Erreur."); }
  }
  $("nl-send").onclick = async () => { try { const n = await nlSave(); $("nl-ed").hidden = true; await nlSend(n.id); } catch (x) { if (!unauth(x)) say("nl-emsg", x.message || "Erreur."); } };
  let nlTimer = null;
  function nlWatch(id) { clearInterval(nlTimer); const tick = async () => { try { const d = await call("GET", "admin/newsletter/" + id); say("nl-msg", "Envoi : " + d.ok + " / " + d.total + (d.failed ? " (" + d.failed + " échec(s))" : "") + " — " + (NL_ST[d.status] || d.status), true); await loadNews(); if (d.status !== "sending") clearInterval(nlTimer); } catch { clearInterval(nlTimer); } }; tick(); nlTimer = setInterval(tick, 3000); }
  $("nl-add").onsubmit = async (e) => { e.preventDefault(); const f = e.target; try { const r = await call("POST", "admin/newsletter/subscribers", { emails: f.elements.emails.value, lang: f.elements.lang.value }); say("nl-amsg", r.added + " ajoutée(s), " + r.existing + " déjà connue(s)" + (r.invalid.length ? ", invalide(s) : " + r.invalid.join(", ") : "") + ".", !r.invalid.length); f.elements.emails.value = ""; await loadNews(); } catch (x) { if (!unauth(x)) say("nl-amsg", x.message || "Erreur."); } };
  let nlQ = null; $("nl-q").oninput = () => { clearTimeout(nlQ); nlQ = setTimeout(loadNews, 300); }; $("nl-st").onchange = loadNews;
  document.querySelector('.tabs [data-t="news"]').addEventListener("click", loadNews);

  /* ---------- formation : attestations ---------- */
  async function loadMooc() {
    let r; try { r = await call("GET", "admin/mooc"); } catch (e) { if (!unauth(e)) say("mooc-msg", e.message || "Erreur."); return; }
    const k = $("mooc-kpi"), item = (l, v) => { const d = document.createElement("div"); d.className = "kpi"; const b = document.createElement("b"); b.textContent = v; const sp = document.createElement("span"); sp.textContent = l; d.append(b, sp); return d; };
    k.replaceChildren(item("Examens remis", String(r.stats.attempts || 0)), item("Réussites", String(r.stats.passed || 0)), item("Attestations valides", String(r.stats.certs || 0)), item("Score moyen", Math.round((r.stats.avg || 0) * 100) + " %"));
    loadLearners(r);
    const tb = $("mooc-rows"); tb.replaceChildren(); if (!r.certs.length) { const tr = tb.insertRow(), td = tr.insertCell(); td.colSpan = 7; td.textContent = "Aucune attestation pour l'instant."; }
    for (const c of r.certs) { const tr = tb.insertRow(); tr.insertCell().textContent = c.id; tr.insertCell().textContent = c.name; tr.insertCell().textContent = c.created_at.slice(0, 10); tr.insertCell().textContent = Math.round(c.pct * 100) + " %" + (c.mention ? " (mention)" : ""); tr.insertCell().textContent = Math.round(c.carte * 100) + " / " + Math.round(c.survie * 100); tr.insertCell().textContent = c.revoked ? "Révoquée" : "Valide";
      const b = document.createElement("button"); b.type = "button"; b.className = "btn ghost sm"; b.textContent = c.revoked ? "Rétablir" : "Révoquer"; b.onclick = async () => { try { await call("POST", "admin/mooc/" + c.id + "/revoke", { revoked: !c.revoked }); await loadMooc(); } catch (e) { if (!unauth(e)) say("mooc-msg", e.message || "Erreur."); } }; tr.insertCell().append(b); }
  }
  async function loadLearners(r) {
    const tb = $("mooc-learners"); tb.replaceChildren(); if (!r.learners.length) { const tr = tb.insertRow(), td = tr.insertCell(); td.colSpan = 7; td.textContent = "Aucun compte."; return; }
    for (const l of r.learners) { const tr = tb.insertRow(); [l.name + (l.role === "admin" ? " · admin" : ""), l.email, l.created, l.last || "—", l.modules + "/14", String(l.certs)].forEach((v) => (tr.insertCell().textContent = v));
      const td = tr.insertCell(), rs = document.createElement("button"), de = document.createElement("button"); rs.type = de.type = "button"; rs.className = de.className = "btn ghost sm"; rs.textContent = "Réinitialiser le mot de passe"; de.textContent = "Supprimer";
      rs.onclick = async () => { try { const x = await call("POST", "admin/mooc/learners/" + l.id + "/reset", {}); say("mooc-lmsg", "Mot de passe temporaire de " + l.email + " : " + x.password + " (affiché une seule fois ; les sessions ouvertes sont fermées).", true); } catch (e) { if (!unauth(e)) say("mooc-lmsg", e.message || "Erreur."); } };
      de.onclick = async () => { if (!confirm("Supprimer le compte de " + l.email + " et sa progression ?")) return; try { await call("DELETE", "admin/mooc/learners/" + l.id); await loadMooc(); } catch (e) { if (!unauth(e)) say("mooc-lmsg", e.message || "Erreur."); } };
      const ro = document.createElement("button"); ro.type = "button"; ro.className = "btn ghost sm"; ro.textContent = l.role === "admin" ? "Retirer le rôle admin" : "Nommer administrateur";
      ro.onclick = async () => { if (l.role !== "admin" && !confirm(l.email + " aura accès à toute l'administration du site. Continuer ?")) return; try { await call("PUT", "admin/mooc/learners/" + l.id + "/role", { role: l.role === "admin" ? "user" : "admin" }); await loadMooc(); } catch (e) { if (!unauth(e)) say("mooc-lmsg", e.message || "Erreur."); } };
      td.append(ro, " ", rs, " ", de); }
  }
  $("mooc-re").onclick = loadMooc; document.querySelector('.tabs [data-t="mooc"]').addEventListener("click", loadMooc);
  async function boot() { try { await call("GET", "admin/me"); show(true); await load(); await loadSite(); await loadContent(); await loadMsgs(); await loadPdfs(); } catch (e) { show(false); say("lmsg", e.status === 403 ? "Ce compte n'est pas administrateur. Connectez-vous avec un compte administrateur." : e.status === 401 ? "Connectez-vous avec votre compte administrateur pour accéder à l'administration." : (e.message || "Erreur.")); } }

  document.querySelectorAll(".tabs button").forEach((b) => (b.onclick = () => { document.querySelectorAll(".tabs button").forEach((x) => x.setAttribute("aria-selected", String(x === b))); document.querySelectorAll("[data-p]").forEach((s) => (s.hidden = s.dataset.p !== b.dataset.t)); }));
  const unauth = (e) => { if (e.status === 401 || e.status === 403) { show(false); say("lmsg", e.status === 403 ? "Ce compte n'est pas administrateur." : "Session expirée : reconnectez-vous avec votre compte."); return true; } return false; };

  async function load() { try { notes = await call("GET", "admin/notes"); } catch (e) { if (!unauth(e)) say("nmsg", e.message); return; } renderRows(); }
  function renderRows() {
    const tb = $("rows"); tb.replaceChildren(); if (!notes.length) { const tr = el("tr"), td = el("td", "", "Aucune note. Créez la première."); td.colSpan = 6; tr.append(td); tb.append(tr); return; }
    for (const n of notes) { const tr = el("tr"), act = el("div", "act"), ed = el("button", "btn ghost sm", "Modifier"), tg = el("button", "btn ghost sm", n.published ? "Dépublier" : "Publier"), del = el("button", "btn ghost sm", "Supprimer");
      ed.onclick = () => openEditor(n); tg.onclick = async () => { try { await call("PUT", "admin/notes/" + n.id, { ...n, published: !n.published }); say("nmsg", n.published ? "Note dépubliée." : "Note publiée.", true); await load(); } catch (e) { if (!unauth(e)) say("nmsg", e.message); } };
      del.onclick = async () => { if (!confirm(`Supprimer définitivement « ${n.title_fr || n.title_en} » ?`)) return; try { await call("DELETE", "admin/notes/" + n.id); say("nmsg", "Note supprimée.", true); await load(); } catch (e) { if (!unauth(e)) say("nmsg", e.message); } };
      act.append(ed, tg, del); const st = el("td"); st.append(el("span", n.published ? "live" : "draft", n.published ? "● Publiée" : "○ Brouillon"), n.pinned ? " ★" : "");
      const c = el("td"); c.append(el("span", "tag " + n.category, CAT[n.category] || n.category)); const a = el("td"); a.append(act);
      tr.append(el("td", "mono", n.version || "—"), el("td", "mono", n.date), el("td", "", n.title_fr || n.title_en), c, st, a); tb.append(tr); }
  }
  function openEditor(n) {
    editing = n && n.id ? n : null; const f = $("ed"); f.hidden = false; $("edt").textContent = editing ? "Modifier la note" : "Nouvelle note"; say("emsg", ""); $("preview").hidden = true;
    const v = n || { version: "", category: "new", date: new Date().toISOString().slice(0, 10), title_fr: "", title_en: "", body_fr: "", body_en: "", published: true, pinned: false };
    for (const k of ["version", "date", "category", "title_fr", "title_en", "body_fr", "body_en"]) f.elements[k].value = v[k]; f.elements.published.checked = !!v.published; f.elements.pinned.checked = !!v.pinned; f.scrollIntoView({ behavior: "smooth", block: "start" }); f.elements.version.focus();
  }
  const formData = () => { const f = $("ed").elements; return { version: f.version.value, date: f.date.value, category: f.category.value, title_fr: f.title_fr.value, title_en: f.title_en.value, body_fr: f.body_fr.value, body_en: f.body_en.value, published: f.published.checked, pinned: f.pinned.checked }; };
  $("new").onclick = () => openEditor(null); $("cancel").onclick = () => ($("ed").hidden = true);
  $("prev").onclick = () => { const d = formData(), p = $("preview"); p.replaceChildren(el("h3", "", d.title_fr || d.title_en || "—"), md(d.body_fr || d.body_en), el("hr"), el("h3", "", d.title_en || d.title_fr || "—"), md(d.body_en || d.body_fr)); p.hidden = false; };
  $("ed").onsubmit = async (e) => { e.preventDefault(); say("emsg", ""); try { const d = formData(); if (editing) await call("PUT", "admin/notes/" + editing.id, d); else await call("POST", "admin/notes", d); $("ed").hidden = true; say("nmsg", "Note enregistrée.", true); await load(); } catch (er) { if (!unauth(er)) say("emsg", er.message); } };

  async function loadSite() { try { const s = await (await fetch(api + "site")).json(), f = $("sf").elements; f.banner_fr.value = s.banner_fr || ""; f.banner_en.value = s.banner_en || ""; f.version.value = s.version || ""; } catch { /* réglages vides */ } }
  $("sf").onsubmit = async (e) => { e.preventDefault(); const f = $("sf").elements; try { await call("PUT", "admin/site", { banner_fr: f.banner_fr.value, banner_en: f.banner_en.value, version: f.version.value }); say("smsg", "Enregistré.", true); } catch (er) { if (!unauth(er)) say("smsg", er.message); } };
  /* contenu des sections */
  const KEYS = { hero: "Accroche et résumé", context: "Contexte et problématique", goals: "Objectifs et périmètre", solution: "Solution et livrables", timeline: "Calendrier", budget: "Budget et financement", team: "Équipe et partenaires", risks: "Risques", cta: "Appel à l'action et contact", history: "Histoire des cartes", library: "Bibliothèque PDF" };
  let cdata = {};
  const showKey = () => { $("cjson").value = JSON.stringify(cdata[$("ckey").value], null, 2); };
  async function loadContent() { try { cdata = await (await fetch(api + "content")).json(); } catch { return; } const sel = $("ckey"), cur = sel.value; sel.replaceChildren(...Object.keys(KEYS).filter((k) => k in cdata).map((k) => { const o = el("option", "", KEYS[k]); o.value = k; return o; })); if (cur) sel.value = cur; showKey(); }
  $("ckey").onchange = () => { showKey(); say("cmsg", ""); };
  $("cform").onsubmit = async (e) => { e.preventDefault(); let v; try { v = JSON.parse($("cjson").value); } catch (er) { return say("cmsg", "JSON invalide : " + er.message); }
    try { await call("PUT", "admin/content/" + $("ckey").value, { value: v }); say("cmsg", "Enregistré : le site est à jour.", true); await loadContent(); } catch (er) { if (!unauth(er)) say("cmsg", er.message); } };
  $("creset").onclick = async () => { if (!confirm("Rétablir le contenu d'origine de cette section ? Vos modifications seront perdues.")) return; try { await call("DELETE", "admin/content/" + $("ckey").value); say("cmsg", "Contenu d'origine rétabli.", true); await loadContent(); } catch (er) { if (!unauth(er)) say("cmsg", er.message); } };
  /* messages de contact */
  const KIND = { test: "Tester", join: "Rejoindre", fund: "Financer", meet: "Rendez-vous", library: "Bibliothèque", other: "Autre" };
  async function loadMsgs() { let ms; try { ms = await call("GET", "admin/messages"); } catch (e) { unauth(e); return; } const tb = $("mrows"); tb.replaceChildren(); $("mcount").textContent = ms.filter((m) => !m.handled).length ? "(" + ms.filter((m) => !m.handled).length + ")" : "";
    if (!ms.length) { const tr = el("tr"), td = el("td", "", "Aucun message."); td.colSpan = 5; tr.append(td); tb.append(tr); return; }
    for (const m of ms) { const tr = el("tr"), act = el("div", "act"), h = el("button", "btn ghost sm", m.handled ? "Rouvrir" : "Traité"), d = el("button", "btn ghost sm", "Supprimer"), c = el("td"), b = el("td");
      h.onclick = async () => { try { await call("PUT", "admin/messages/" + m.id, { handled: !m.handled }); await loadMsgs(); } catch (e) { if (!unauth(e)) say("mmsg", e.message); } };
      d.onclick = async () => { if (!confirm("Supprimer ce message ?")) return; try { await call("DELETE", "admin/messages/" + m.id); await loadMsgs(); } catch (e) { if (!unauth(e)) say("mmsg", e.message); } };
      c.append(el("div", "", m.name), el("div", "mono", m.email)); b.append(el("div", "", m.message)); b.style.whiteSpace = "pre-wrap"; act.append(h, d); const a = el("td"); a.append(act);
      tr.append(el("td", "mono", m.created_at.slice(0, 16).replace("T", " ")), el("td", "", (KIND[m.kind] || m.kind) + (m.handled ? " ✓" : "")), c, b, a); tb.append(tr); } }
  $("mrefresh").onclick = loadMsgs;
  /* bibliothèque de PDF : dépôt, suivi de l'OCR, fiches */
  let pdfs = [], editingPdf = null, pollT = 0; const SIZE = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + " Mo" : Math.max(1, Math.round(n / 1024)) + " ko");
  const STATE = { pending: "En attente", processing: "Extraction…", done: "Indexé", failed: "Échec" };
  async function loadPdfs() {
    clearTimeout(pollT); let j; try { j = await call("GET", "admin/library"); } catch (e) { unauth(e); return; } pdfs = j.docs; const t = j.tools || {};
    $("toolsmsg").textContent = !t.pdftotext ? "pdftotext est introuvable sur le serveur : aucun texte ne peut être extrait (installez poppler-utils)." : !t.tesseract ? "tesseract est introuvable : l'OCR des scans est désactivé ; le texte des PDF « texte » reste indexé." : "Extraction du texte et OCR disponibles (taille maximale : " + j.max_mb + " Mo par fichier).";
    renderPdfs(); if (pdfs.some((p) => p.status === "pending" || p.status === "processing")) pollT = setTimeout(loadPdfs, 2000);
  }
  function renderPdfs() {
    const tb = $("pdfrows"); tb.replaceChildren(); if (!pdfs.length) { const tr = el("tr"), td = el("td", "", "Aucun PDF déposé."); td.colSpan = 5; tr.append(td); tb.append(tr); return; }
    for (const p of pdfs) { const tr = el("tr"), act = el("div", "act"), ed = el("button", "btn ghost sm", "Modifier"), tg = el("button", "btn ghost sm", p.published ? "Dépublier" : "Publier"), op = el("a", "btn ghost sm", "Ouvrir"), del = el("button", "btn ghost sm", "Supprimer");
      ed.onclick = () => openPdf(p); op.href = api + "library/file/" + p.id; op.target = "_blank"; op.rel = "noopener";
      tg.onclick = async () => { try { await call("PUT", "admin/library/" + p.id, { ...p, published: !p.published }); say("lmsg2", p.published ? "Document dépublié." : "Document publié.", true); await loadPdfs(); } catch (e) { if (!unauth(e)) say("lmsg2", e.message); } };
      del.onclick = async () => { if (!confirm(`Supprimer « ${p.title} » et son texte indexé ?`)) return; try { await call("DELETE", "admin/library/" + p.id); say("lmsg2", "Document supprimé.", true); await loadPdfs(); } catch (e) { if (!unauth(e)) say("lmsg2", e.message); } };
      act.append(ed, tg, op, del); const t = el("td"); t.append(el("div", "", p.title), el("div", "small", [p.pub, SIZE(p.size)].filter(Boolean).join(" · "))); const s = el("td"), sp = el("span", "s-" + p.status, STATE[p.status] + (p.status === "processing" ? " " + p.progress + " %" : "")); s.append(sp, p.published ? " ● publié" : " ○ brouillon"); if (p.error) s.append(el("div", "small", p.error)); const a = el("td"); a.append(act);
      tr.append(t, el("td", "mono", p.pages ? String(p.pages) : "—"), el("td", "small", p.status === "done" ? (p.ocr_pages ? p.ocr_pages + " pages par OCR" : "couche texte") : "—"), s, a); tb.append(tr); }
  }
  function upload(file, o, bar) { return new Promise((ok, ko) => { const x = new XMLHttpRequest(); x.open("POST", api + "admin/library/upload?" + new URLSearchParams({ name: file.name, ocr_lang: o.lang, force_ocr: o.force ? "1" : "0" })); x.withCredentials = true; x.setRequestHeader("content-type", "application/pdf");
    x.upload.onprogress = (e) => { if (e.lengthComputable) bar.style.width = Math.round(e.loaded * 100 / e.total) + "%"; }; x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch { /* ignoré */ } x.status < 300 ? ok(j) : ko(Object.assign(new Error(j.error || "Erreur " + x.status), { status: x.status })); }; x.onerror = () => ko(new Error("Envoi interrompu (réseau ou taille maximale du serveur).")); x.send(file); }); }
  async function addFiles(files) {
    const list = [...files].filter((f) => /\.pdf$/i.test(f.name) || f.type === "application/pdf"); if (!list.length) return say("lmsg2", "Seuls les fichiers PDF sont acceptés.");
    say("lmsg2", ""); const o = { lang: $("ocrlang").value, force: $("forceocr").checked };
    for (const f of list) { const row = el("div", "up"), pb = el("div", "pb"), bar = el("i"); pb.append(bar); row.append(el("div", "", f.name + " (" + SIZE(f.size) + ")"), pb); $("uplist").append(row);
      try { await upload(f, o, bar); bar.style.width = "100%"; row.append(el("div", "small s-done", "Envoyé : extraction du texte en cours.")); } catch (e) { if (e.status === 401) { unauth(e); return; } row.append(el("div", "small s-failed", e.message)); } }
    await loadPdfs(); setTimeout(() => $("uplist").replaceChildren(), 6000);
  }
  const drop = $("drop"); ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); })); ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", (e) => addFiles(e.dataTransfer.files)); $("pdffiles").onchange = (e) => { addFiles(e.target.files); e.target.value = ""; }; drop.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("pdffiles").click(); } });
  function openPdf(p) {
    editingPdf = p; const f = $("pdfform"); f.hidden = false; say("pdfmsg", ""); $("pdft").textContent = "Fiche : " + p.title; const th = f.elements.theme; th.replaceChildren(); const themes = [...(((cdata.catalog || {}).themes) || []).map((t) => [t.id, t.label.fr])]; if (!themes.some((t) => t[0] === "autres")) themes.push(["autres", "Autres"]); if (!themes.some((t) => t[0] === p.theme)) themes.push([p.theme, p.theme]);
    for (const [id, l] of themes) { const o = el("option", "", l); o.value = id; th.append(o); } th.value = p.theme;
    $("taglist").replaceChildren(...(((cdata.catalog || {}).tags) || []).map((t) => { const o = el("option"); o.value = t.label.fr; return o; }));
    for (const k of ["title", "pub", "org", "lang", "desc_fr", "desc_en", "licence"]) f.elements[k].value = p[k] || ""; f.elements.year.value = p.year || ""; f.elements.tags.value = p.tags.map((t) => t.label).join(", "); f.elements.published.checked = !!p.published; f.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  $("pdfcancel").onclick = () => ($("pdfform").hidden = true);
  $("pdfform").onsubmit = async (e) => { e.preventDefault(); const f = $("pdfform").elements; const known = Object.fromEntries((((cdata.catalog || {}).tags) || []).map((t) => [t.label.fr.toLowerCase(), t.id]));
    const tags = f.tags.value.split(",").map((s) => s.trim()).filter(Boolean).map((l) => ({ id: known[l.toLowerCase()], label: l })); 
    try { await call("PUT", "admin/library/" + editingPdf.id, { title: f.title.value, pub: f.pub.value, year: f.year.value, org: f.org.value, theme: f.theme.value, lang: f.lang.value, tags, desc_fr: f.desc_fr.value, desc_en: f.desc_en.value, licence: f.licence.value, published: f.published.checked }); $("pdfform").hidden = true; say("lmsg2", "Fiche enregistrée.", true); await loadPdfs(); } catch (er) { if (!unauth(er)) say("pdfmsg", er.message); } };
  $("pdfre").onclick = async () => { try { await call("POST", "admin/library/" + editingPdf.id + "/reprocess", { ocr_lang: $("ocrlang").value, force_ocr: $("forceocr").checked }); say("pdfmsg", "Extraction relancée.", true); await loadPdfs(); } catch (er) { if (!unauth(er)) say("pdfmsg", er.message); } };
  boot();
})();
