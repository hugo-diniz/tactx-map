/* Veille de stage (page privée) : offres, sources, réglages, journal. Réservée aux comptes administrateurs (l'API refuse tout autre accès). */
(function () {
  const $ = (id) => document.getElementById(id), api = "../api/admin/stage";
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const call = async (m, p, b) => { const r = await fetch(api + p, { method: m, credentials: "same-origin", headers: m !== "GET" ? { "content-type": "application/json" } : {}, body: m !== "GET" ? JSON.stringify(b || {}) : undefined }); let j = {}; try { j = await r.json(); } catch { /* corps vide */ } if (!r.ok) throw Object.assign(new Error(j.error || "Erreur " + r.status), { status: r.status }); return j; };
  const say = (id, t, ok) => { const n = $(id); n.textContent = t || ""; n.className = "msg " + (t ? (ok ? "ok" : "err") : ""); };
  const LAB = { new: "Nouvelle", seen: "Vue", interested: "Intéressé", applied: "Postulé", interview: "Entretien", offer: "Proposition", rejected: "Refusée", ignored: "Ignorée" };
  const fmt = (d) => d ? new Date(d).toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
  let st = null, filter = "active", timer = null;
  const show = (on) => { $("login").hidden = on; $("app").hidden = !on; };

  function kpis() {
    const c = st.counts, k = $("kpi"); k.textContent = "";
    const add = (l, v, s) => { const d = el("div", "kpi"); d.append(el("b", "", v), el("span", "", l + (s ? " · " + s : ""))); k.append(d); };
    add("Nouvelles offres", c.new || 0); add("Très pertinentes (≥ 70)", c.top || 0); add("Intéressantes", c.interested || 0); add("Candidatures", (c.applied || 0) + (c.interview || 0) + (c.offer || 0), (c.interview || 0) + " entretien(s)");
    add("Dernière veille", st.last_run ? fmt(st.last_run) : "jamais", st.cfg.enabled ? (st.next_run ? "prochaine " + fmt(st.next_run) : "") : "désactivée");
    $("win").textContent = "Fenêtre du stage : " + st.cfg.start.split("-").reverse().join("/") + " → " + st.cfg.end.split("-").reverse().join("/") + " (± " + st.cfg.flex_days + " jours) · " + (st.mail.enabled ? "e-mail actif" : "e-mail non configuré");
  }
  function chips() {
    const c = st.counts, box = $("chips"); box.textContent = "";
    for (const [k, l] of [["active", "À traiter"], ...Object.entries(LAB).map(([a, b]) => [a, b]), ["all", "Toutes"]]) { const b = el("button", "", l + (k === "all" ? " (" + (c.total || 0) + ")" : c[k] != null ? " (" + c[k] + ")" : "")); b.type = "button"; b.setAttribute("aria-pressed", String(filter === k)); b.onclick = () => { filter = k; chips(); loadOffers(); }; box.append(b); }
  }
  async function loadOffers() {
    const q = new URLSearchParams(); if (filter !== "all") q.set("status", filter); if (+$("fmin").value) q.set("min", $("fmin").value); if ($("fok").checked) q.set("dates", "ok"); if ($("fq").value.trim()) q.set("q", $("fq").value.trim());
    let rows; try { rows = await call("GET", "/offers?" + q); } catch (e) { return say("rmsg", e.message); }
    const box = $("olist"); box.textContent = ""; if (!rows.length) { box.append(el("div", "vs-empty", st.counts.total ? "Aucune offre ne correspond à ces filtres." : "Aucune offre pour l'instant. Activez une source (onglet Sources), vérifiez la fenêtre de dates puis lancez la veille.")); return; }
    for (const o of rows) box.append(card(o));
  }
  function card(o) {
    const d = el("article", "vs-offer" + (o.status === "new" ? " is-new" : "") + (o.status === "rejected" || o.status === "ignored" ? " is-bad" : ""));
    const sc = el("div", "vs-sc " + (o.score >= 70 ? "vh" : o.score >= 45 ? "vm" : "vl"), String(o.score)); sc.append(el("small", "", "/100")); d.append(sc);
    const b = el("div"); const h = el("h3"), a = el("a", "", o.title); a.href = o.url; a.target = "_blank"; a.rel = "noopener noreferrer"; h.append(a); b.append(h);
    b.append(el("p", "vs-meta", [o.company, o.location, o.source, "trouvée " + fmt(o.found_at)].filter(Boolean).join(" · ")));
    b.append(el("span", "vs-tag " + (o.dates_ok === 1 ? "ok" : o.dates_ok === -1 ? "bad" : "ask"), (o.dates_ok === 1 ? "✓ " : o.dates_ok === -1 ? "✗ " : "? ") + (o.dates_info || "Dates non précisées")));
    if (o.excerpt) b.append(el("p", "vs-exc", o.excerpt + "…")); if (o.reasons.length) b.append(el("p", "vs-why", o.reasons.join(" · ")));
    const acts = el("div", "vs-acts"), sel = el("select"); sel.setAttribute("aria-label", "Statut");
    for (const [k, l] of Object.entries(LAB)) { const op = el("option", "", l); op.value = k; if (k === o.status) op.selected = true; sel.append(op); }
    sel.onchange = async () => { try { await call("PUT", "/offers/" + o.id, { status: sel.value }); await refresh(false); } catch (e) { say("rmsg", e.message); } };
    const note = el("textarea"); note.rows = 1; note.placeholder = "Notes (contact, date de relance…)"; note.value = o.notes || ""; note.onchange = async () => { try { await call("PUT", "/offers/" + o.id, { notes: note.value }); } catch (e) { say("rmsg", e.message); } };
    const del = el("button", "btn ghost sm", "Supprimer"); del.type = "button"; del.onclick = async () => { if (!confirm("Supprimer cette offre ?")) return; try { await call("DELETE", "/offers/" + o.id); await refresh(true); } catch (e) { say("rmsg", e.message); } };
    acts.append(sel, note, del); b.append(acts); d.append(b); return d;
  }
  function sources() {
    const t = $("srows"); t.textContent = "";
    for (const s of st.sources) {
      const tr = el("tr"), name = el("td"); name.append(el("b", "", s.name)); if (s.url) { name.append(el("br")); name.append(el("span", "small", s.url)); }
      const needs = s.kind === "francetravail" ? !st.creds.francetravail : s.kind === "adzuna" ? !st.creds.adzuna : false;
      tr.append(name, el("td", "", { francetravail: "API France Travail", adzuna: "API Adzuna", rss: "Flux RSS", html: "Page web" }[s.kind]), el("td", "", fmt(s.last_run)));
      tr.append(el("td", needs ? "s-failed" : s.last_status.startsWith("erreur") ? "s-failed" : "s-done", needs ? "clés absentes du .env" : s.last_run ? (s.last_status === "ok" ? s.last_count + " trouvée(s)" : s.last_status) : "jamais lancée"));
      const td = el("td"), act = el("div", "act");
      const tg = el("button", "btn ghost sm", s.enabled ? "Désactiver" : "Activer"); tg.type = "button"; tg.onclick = async () => { try { await call("PUT", "/sources/" + s.id, { enabled: !s.enabled }); await refresh(false); } catch (e) { say("smsg", e.message); } };
      const ts = el("button", "btn ghost sm", "Tester"); ts.type = "button"; ts.onclick = async () => { ts.disabled = true; ts.textContent = "Test…"; try { const r = await call("POST", "/sources/" + s.id + "/test"); say("smsg", r.ok ? s.name + " : " + r.found + " lue(s), " + r.kept + " retenue(s)" + (r.sample.length ? ". Meilleure : " + r.sample[0].title + " (" + r.sample[0].score + "/100)" : "") : s.name + " : " + r.error, r.ok); } catch (e) { say("smsg", e.message); } ts.disabled = false; ts.textContent = "Tester"; };
      act.append(tg, ts); if (s.kind === "rss" || s.kind === "html") { const rm = el("button", "btn ghost sm", "Retirer"); rm.type = "button"; rm.onclick = async () => { if (!confirm("Retirer cette source ?")) return; try { await call("DELETE", "/sources/" + s.id); await refresh(false); } catch (e) { say("smsg", e.message); } }; act.append(rm); }
      td.append(act); tr.append(td); t.append(tr);
    }
  }
  function presets() {
    const box = $("presets"); box.textContent = ""; const have = new Set(st.sources.map((x) => x.url));
    for (const p of st.presets || []) { const row = el("div", "vs-pre"), t = el("div"); t.append(el("b", "", p.name)); if (p.note) t.append(el("div", "small", p.note)); const b = el("button", "btn ghost sm", have.has(p.url) ? "Déjà ajoutée" : "Ajouter"); b.type = "button"; b.disabled = have.has(p.url);
      b.onclick = async () => { try { await call("POST", "/sources", p); say("smsg", "« " + p.name + " » ajoutée. Cliquez sur « Tester » dans la liste.", true); await refresh(false); } catch (e) { say("smsg", e.message); } }; row.append(t, b); box.append(row); }
  }
  function cfgForm() {
    const f = $("cfgf"), c = st.cfg; if (document.activeElement && f.contains(document.activeElement)) return;
    for (const k of ["to", "start", "end", "flex_days", "every_min", "min_score", "notify_min_score", "max_per_mail", "followup_days"]) f.elements[k].value = c[k];
    for (const k of ["queries", "keywords", "locations"]) f.elements[k].value = (c[k] || []).join("\n");
    for (const k of ["enabled", "must_internship", "exclude_alt"]) f.elements[k].checked = !!c[k];
    $("mailstate").textContent = st.mail.enabled ? "E-mails envoyés depuis " + st.mail.from + "." : "Le courrier n'est pas configuré (SMTP_HOST et PUBLIC_URL dans .env) : la veille fonctionne, mais aucun e-mail ne partira.";
  }
  function log() {
    const t = $("lrows"); t.textContent = ""; for (const r of st.runs) { const tr = el("tr"); tr.append(el("td", "", fmt(r.started_at)), el("td", "", r.trigger === "auto" ? "automatique" : "manuel"), el("td", "", r.finished_at ? String(r.found) : "en cours…"), el("td", "", String(r.kept)), el("td", "", String(r.added)), el("td", "", r.mailed ? r.mailed + " offre(s)" : "—"), el("td", r.error ? "s-failed" : "", r.error || "—")); t.append(tr); }
    if (!st.runs.length) { const tr = el("tr"), td = el("td", "small", "Aucune veille lancée."); td.colSpan = 7; tr.append(td); t.append(tr); }
  }
  async function refresh(offersToo) {
    st = await call("GET", "/"); kpis(); chips(); sources(); presets(); cfgForm(); log();
    $("run").disabled = st.running; $("run").textContent = st.running ? "Veille en cours… " + (st.progress || "") : "Lancer la veille maintenant";
    if (offersToo) await loadOffers(); clearTimeout(timer); if (st.running) timer = setTimeout(() => refresh(true).catch(() => {}), 2000);
  }
  async function boot() { try { await refresh(true); show(true); } catch (e) { show(false); $("lmsg").textContent = e.status === 403 ? "Ce compte n'est pas administrateur." : e.status === 401 ? "Connectez-vous avec le compte administrateur, puis revenez ici." : e.message; } }

  document.querySelectorAll(".tabs button").forEach((b) => b.addEventListener("click", () => { document.querySelectorAll(".tabs button").forEach((x) => x.setAttribute("aria-selected", String(x === b))); document.querySelectorAll("[data-p]").forEach((s) => { s.hidden = s.dataset.p !== b.dataset.t; }); }));
  $("run").onclick = async () => { try { say("rmsg", ""); await call("POST", "/run"); await refresh(true); } catch (e) { say("rmsg", e.message); } };
  for (const id of ["fmin", "fok"]) $(id).onchange = loadOffers; let ft = null; $("fq").oninput = () => { clearTimeout(ft); ft = setTimeout(loadOffers, 300); };
  $("addf").onsubmit = async (e) => { e.preventDefault(); const f = e.target, b = Object.fromEntries(new FormData(f)); try { await call("POST", "/offers", b); f.reset(); say("amsg", "Offre ajoutée au suivi (statut « Intéressé »).", true); await refresh(true); } catch (er) { say("amsg", er.message); } };
  $("srcf").onsubmit = async (e) => { e.preventDefault(); const f = e.target, b = Object.fromEntries(new FormData(f)); b.follow = f.elements.follow.checked; b.assume_stage = f.elements.assume_stage.checked; b.pages = +f.elements.pages.value || 1; try { await call("POST", "/sources", b); f.reset(); f.elements.follow.checked = true; f.elements.pages.value = 1; say("smsg", "Source ajoutée. Utilisez « Tester » pour voir ce qu'elle renvoie.", true); await refresh(false); } catch (er) { say("smsg", er.message); } };
  $("cfgf").onsubmit = async (e) => { e.preventDefault(); const f = e.target, b = {}; for (const k of ["to", "start", "end"]) b[k] = f.elements[k].value; for (const k of ["flex_days", "every_min", "min_score", "notify_min_score", "max_per_mail", "followup_days"]) b[k] = +f.elements[k].value; for (const k of ["queries", "keywords", "locations"]) b[k] = f.elements[k].value.split("\n"); for (const k of ["enabled", "must_internship", "exclude_alt"]) b[k] = f.elements[k].checked;
    try { await call("PUT", "/config", b); say("cmsg", "Réglages enregistrés.", true); await refresh(true); } catch (er) { say("cmsg", er.message); } };
  $("resc").onclick = async () => { try { const r = await call("POST", "/rescore"); say("cmsg", r.rescored + " offre(s) recalculée(s).", true); await refresh(true); } catch (er) { say("cmsg", er.message); } };
  $("mtest").onclick = async () => { try { await call("POST", "/mail-test", { to: $("cfgf").elements.to.value.split(",")[0].trim() }); say("cmsg", "E-mail de test envoyé.", true); } catch (er) { say("cmsg", er.message); } };
  boot();
})();
