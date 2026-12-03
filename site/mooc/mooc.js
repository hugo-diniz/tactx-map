/* TACTX Field — MOOC : cours, exercices, QCM (corrigés par le serveur), examen final, attestation. Rien n'est injecté en HTML : tout passe par textContent. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id), app = $("app"), SVGNS = "http://www.w3.org/2000/svg";
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const sv = (tag, attrs, txt) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs || {}) e.setAttribute(k, attrs[k]); if (txt != null) e.textContent = txt; return e; };
  const fmt = (text, into) => { const f = into || document.createDocumentFragment(); String(text).split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/).forEach((p) => { if (!p) return; if (p.startsWith("**")) f.append(el("strong", "", p.slice(2, -2))); else if (p[0] === "`") f.append(el("code", "", p.slice(1, -1))); else if (p[0] === "*") f.append(el("em", "", p.slice(1, -1))); else f.append(document.createTextNode(p)); }); return f; };
  const field = (o) => { const e = document.createElement("input"); for (const k in o) { if (k.includes("-")) e.setAttribute(k, o[k]); else e[k] = o[k]; } return e; };
  const pctTxt = (x) => Math.round(x * 100) + " %";
  /* ---------- progression locale (aucun compte) ---------- */
  const KEY = "tmw_mooc";
  const load = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || "{}"); return { read: o.read || {}, quiz: o.quiz || {}, certs: Array.isArray(o.certs) ? o.certs : [] }; } catch { return { read: {}, quiz: {}, certs: [] }; } };
  const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* stockage indisponible */ } };
  let S = load(), C = null, U = null, afterLogin = "", MAIL = false;
  const LANG = (() => { let l = null; try { l = localStorage.getItem("tmw_lang"); } catch { /* ignoré */ } return l === "en" || l === "fr" ? l : /^en/i.test(document.documentElement.lang || "fr") ? "en" : "fr"; })();
  const logged = () => !!U;
  const fromServer = (me) => { U = me; if (me.mail != null) MAIL = !!me.mail; S.read = me.progress.read || {}; S.quiz = me.progress.quiz || {}; S.certs = []; refreshAcct(); };
  const refreshAcct = () => { const a = $("acct"); if (!a) return; a.textContent = U ? "👤 " + U.name.split(" ")[0] : "Se connecter"; a.title = U ? "Mon compte" : "Connexion ou création de compte"; };
  const persist = () => { if (!U) save(S); };
  const api = async (path, opt, method) => { const r = await fetch("../api/mooc/" + path, opt && { method: method || "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ lang: LANG, ...opt }) }); let j = {}; try { j = await r.json(); } catch { /* vide */ } if (!r.ok) throw Object.assign(new Error(j.error || "Erreur " + r.status), { status: r.status }); return j; };
  const mod = (id) => C.modules.find((m) => m.id === id);
  const MODILL = { a1: "sheet", a2: "relief", a3: "grid", a4: "compass", a5: "route", a6: "terrain", a7: "tools", b1: "prep", b2: "shelter", b3: "water", b4: "fire", b5: "signal", b6: "firstaid", b7: "weather" };
  const ill = (n, cls) => { const d = document.createElement("div"); d.className = "ill-frame " + (cls || ""); if (window.TMW_ILL) d.append(TMW_ILL.make(n)); return d; };
  const lessonsRead = (m) => m.lessons.filter((l) => S.read[l.id]).length;

  /* ---------- gabarits ---------- */
  function renderBlocks(blocks, box) {
    for (const b of blocks) {
      if (b.t === "p") { const p = el("p"); fmt(b.x, p); box.append(p); }
      else if (b.t === "h") box.append(el("h4", "", b.x));
      else if (b.t === "ul" || b.t === "ol") { const l = el(b.t); b.x.forEach((i) => l.append(fmt(i, el("li")))); box.append(l); }
      else if (b.t === "note" || b.t === "warn") { const d = el("aside", "call " + b.t); d.append(el("b", "", b.t === "warn" ? "Attention" : "À savoir"), fmt(b.x, el("p"))); box.append(d); }
      else if (b.t === "key") { const d = el("aside", "call key"); d.append(el("b", "", "À retenir")); const l = el("ul"); b.x.forEach((i) => l.append(fmt(i, el("li")))); d.append(l); box.append(d); }
      else if (b.t === "ex") { const d = el("div", "ex"); box.append(d); (b.x === "grid" ? exGrid : exAzimuth)(d); }
    }
  }
  const crumb = (...parts) => { const c = el("nav", "crumb"); parts.forEach((p, i) => { if (i) c.append(" / "); if (p.href) { const a = el("a", "", p.t); a.href = p.href; c.append(a); } else c.append(p.t); }); return c; };
  const setTitle = (t) => { document.title = (t ? t + " — " : "") + "TACTX Field"; };

  /* ---------- accueil ---------- */
  function home() {
    setTitle(""); app.replaceChildren();
    const total = C.modules.reduce((n, m) => n + m.lessons.length, 0), done = C.modules.reduce((n, m) => n + lessonsRead(m), 0), passed = C.modules.filter((m) => S.quiz[m.id] && S.quiz[m.id].pass).length;
    const prog = (done + passed) / (total + C.modules.length);
    const hero = el("section", "m-hero"); hero.append(el("span", "tag-mgrs", "FORMATION"), el("h1", "", "Lecture de carte et survie"), el("p", "lead", C.intro));
    const st = el("div", "figs"); [[C.modules.length, "modules"], [total, "leçons"], [C.bank + "", "questions (QCM et examen)"], [Math.round(C.modules.reduce((n, m) => n + m.minutes, 0) / 60) + " h", "de lecture estimée"]].forEach(([a, b]) => { const d = el("div"); d.append(el("b", "", String(a)), el("span", "", b)); st.append(d); }); hero.append(st);
    const bar = el("div", "bar"), fill = el("i"); fill.style.width = Math.round(prog * 100) + "%"; bar.append(fill); bar.setAttribute("role", "progressbar"); bar.setAttribute("aria-valuenow", String(Math.round(prog * 100))); bar.setAttribute("aria-label", "Progression");
    const next = C.modules.find((m) => lessonsRead(m) < m.lessons.length || !(S.quiz[m.id] && S.quiz[m.id].pass)) || C.modules[0];
    const cta = el("p", "cta"); const a = el("a", "btn", prog ? "Reprendre : " + next.title : "Commencer le parcours"); a.href = "#/m/" + next.id; cta.append(a, el("span", "fine", Math.round(prog * 100) + " % accompli" + (U ? "" : " · enregistré sur cet appareil seulement")));
    hero.append(bar, cta);
    if (U) hero.append(el("p", "fine", `Connecté en tant que ${U.name} · progression enregistrée sur le serveur.`));
    else { const bn = el("aside", "call key"); bn.append(el("b", "", "Gardez votre progression"), el("p", "", "Créez un compte gratuit pour enregistrer votre avancement sur le serveur, le retrouver sur tous vos appareils, passer l'examen final et recevoir votre attestation en PDF."));
      const ba = el("a", "btn sm", "Créer un compte ou se connecter"); ba.href = "#/compte"; bn.append(ba); hero.append(bn); }
    hero.append(el("p", "disclaimer", C.disclaimer)); app.append(hero);
    for (const t of C.tracks) {
      const sec = el("section", "track"); sec.append(el("h2", "", t.title), el("p", "lede", t.summary)); const grid = el("div", "mods");
      C.modules.filter((m) => m.track === t.id).forEach((m, i) => {
        const q = S.quiz[m.id], c = el("a", "mod" + (q && q.pass ? " ok" : "")); c.href = "#/m/" + m.id;
        c.append(ill(MODILL[m.id], "mod-ill"), el("span", "no", (t.id === "carte" ? "A" : "B") + (i + 1)), el("h3", "", m.title), el("p", "", m.summary), el("span", "meta", `${lessonsRead(m)}/${m.lessons.length} leçons · ${m.minutes} min · ` + (q ? "QCM " + pctTxt(q.best) + (q.pass ? " ✓" : "") : "QCM à faire")));
        grid.append(c);
      }); sec.append(grid); app.append(sec);
    }
    const ex = el("section", "track exam-box"); ex.append(el("h2", "", "Examen final et attestation"));
    ex.append(el("p", "lede", `${C.exam.questions} questions tirées au sort (${C.exam.per_track} par parcours), ${C.exam.minutes} minutes, réponses corrigées par le serveur. Réussite à ${pctTxt(C.exam.pass)} au total et au moins ${pctTxt(C.exam.pass_track)} dans chaque parcours ; mention à partir de ${pctTxt(C.exam.mention)}. Vous recevez une attestation à numéro vérifiable.`));
    ex.append(el("p", "fine", `QCM de module réussis : ${passed}/${C.modules.length}. Il est recommandé de tous les valider avant de vous présenter.`));
    const b = el("a", "btn", "Passer l'examen"); b.href = "#/examen"; ex.append(b);
    if (U && U.certs.length) { const l = el("div", "mycerts"); l.append(el("h3", "", "Vos attestations")); U.certs.forEach((c) => { const x = el("a", "", `${c.id} · ${c.date}${c.revoked ? " · révoquée" : ""}`); x.href = "#/attestation/" + c.id; l.append(x); }); ex.append(l); }
    const v = el("form", "verify"); v.append(el("label", "", "Vérifier une attestation"), field({ type: "text", placeholder: "TXF-XXXX-XXXX-XXXX", autocomplete: "off", name: "id", maxLength: 24 }), el("button", "btn ghost sm", "Vérifier")); v.onsubmit = (e) => { e.preventDefault(); const id = v.elements.id.value.trim(); if (id) location.hash = "#/attestation/" + encodeURIComponent(id); }; ex.append(v);
    app.append(ex);
  }

  /* ---------- module : leçons + QCM ---------- */
  function moduleView(id) {
    const m = mod(id); if (!m) return notFound(); setTitle(m.title); app.replaceChildren();
    const idx = C.modules.indexOf(m), trackName = C.tracks.find((t) => t.id === m.track).title;
    const head = el("section", "m-head"); const ht = el("div"); ht.append(crumb({ t: "Formation", href: "#/" }, { t: trackName }), el("h1", "", m.title), el("p", "lede", m.summary)); head.classList.add("head-split"); head.append(ht, ill(MODILL[m.id]));
    const ob = el("div", "objs"); ob.append(el("b", "", "Objectifs")); const ul = el("ul"); m.objectives.forEach((o) => ul.append(el("li", "", o))); ob.append(ul); head.append(ob);
    const toc = el("nav", "toc"); toc.setAttribute("aria-label", "Sommaire du module"); m.lessons.forEach((l, i) => { const a = el("a", "", `${i + 1}. ${l.title}`); a.href = "#/m/" + m.id; a.onclick = (e) => { e.preventDefault(); document.getElementById("l-" + l.id).scrollIntoView({ behavior: "smooth", block: "start" }); }; toc.append(a); }); const qa = el("a", "", "QCM du module"); qa.href = "#/m/" + m.id; qa.onclick = (e) => { e.preventDefault(); $("quiz").scrollIntoView({ behavior: "smooth" }); }; toc.append(qa); head.append(toc); app.append(head);
    m.lessons.forEach((l, i) => {
      const s = el("article", "lesson"); s.id = "l-" + l.id; s.append(el("span", "tag-mgrs", `LEÇON ${i + 1}/${m.lessons.length} · ${l.minutes} MIN`), el("h2", "", l.title)); const body = el("div", "prose"); renderBlocks(l.blocks, body); s.append(body);
      const btn = el("button", "btn ghost sm read", ""); const upd = () => { btn.textContent = S.read[l.id] ? "✓ Lu — décocher" : "Marquer comme lue"; btn.classList.toggle("on", !!S.read[l.id]); }; upd(); btn.type = "button"; btn.onclick = async () => { const on = !S.read[l.id]; if (on) S.read[l.id] = 1; else delete S.read[l.id]; persist(); upd(); if (U) { try { fromServer(await api("progress", { read: { [l.id]: on ? 1 : 0 } }, "PUT")); } catch { /* resynchronisé au prochain chargement */ } } }; s.append(btn); app.append(s);
    });
    app.append(quizView(m));
    const nav = el("nav", "pager"); if (C.modules[idx - 1]) { const a = el("a", "btn ghost sm", "← " + C.modules[idx - 1].title); a.href = "#/m/" + C.modules[idx - 1].id; nav.append(a); } if (C.modules[idx + 1]) { const a = el("a", "btn sm", C.modules[idx + 1].title + " →"); a.href = "#/m/" + C.modules[idx + 1].id; nav.append(a); } else { const a = el("a", "btn sm", "Passer à l'examen →"); a.href = "#/examen"; nav.append(a); } app.append(nav);
    window.scrollTo(0, 0);
  }
  function qBlock(q, n, name) {
    const f = el("fieldset", "q"); f.append(el("legend", "", `${n}. ${q.q}`)); if (q.multi) f.append(el("p", "fine", "Plusieurs réponses possibles."));
    q.o.forEach((o, i) => { const lab = el("label", "opt"), inp = el("input"); inp.type = q.multi ? "checkbox" : "radio"; inp.name = name + q.id; inp.value = String(i); lab.append(inp, el("span", "", o)); f.append(lab); }); return f;
  }
  const picked = (f) => [...f.querySelectorAll("input:checked")].map((i) => +i.value);
  function quizView(m) {
    const box = el("section", "quiz"); box.id = "quiz"; box.append(el("span", "tag-mgrs", "QCM"), el("h2", "", "Vérifiez vos acquis"), el("p", "lede", `${m.quiz.length} questions. Réussite à ${pctTxt(C.exam.module_pass)}. Les réponses sont corrigées par le serveur et expliquées.`));
    const form = el("form"), out = el("div", "qres"); m.quiz.forEach((q, i) => form.append(qBlock(q, i + 1, "q-")));
    const go = el("button", "btn", "Corriger"); go.type = "submit"; form.append(go);
    form.onsubmit = async (e) => {
      e.preventDefault(); go.disabled = true; out.replaceChildren();
      const answers = {}, sets = form.querySelectorAll("fieldset"); m.quiz.forEach((q, i) => { answers[q.id] = picked(sets[i]); });
      try {
        const r = await api("quiz/" + m.id, { answers }), prev = S.quiz[m.id] || {}; S.quiz[m.id] = { best: Math.max(prev.best || 0, r.pct), pass: !!(prev.pass || r.pass) }; persist();
        r.items.forEach((it, i) => { const fs = form.querySelectorAll("fieldset")[i]; fs.classList.toggle("good", it.ok); fs.classList.toggle("bad", !it.ok); fs.querySelectorAll("label").forEach((lab, k) => lab.classList.toggle("answer", it.correct.includes(k))); fs.querySelector(".why") && fs.querySelector(".why").remove(); const w = el("p", "why"); w.append(el("b", "", it.ok ? "Correct. " : "Incorrect. "), document.createTextNode(it.why)); fs.append(w); fs.querySelectorAll("input").forEach((x) => (x.disabled = true)); });
        const s = el("div", "score " + (r.pass ? "ok" : "ko")); s.append(el("b", "", `${r.score}/${r.total} — ${pctTxt(r.pct)}`), el("span", "", r.pass ? " Module validé." : " En dessous du seuil de " + pctTxt(C.exam.module_pass) + " : relisez les leçons et recommencez.")); out.append(s);
        const again = el("button", "btn ghost sm", "Recommencer le QCM"); again.type = "button"; again.onclick = () => moduleView(m.id); out.append(again); out.scrollIntoView({ behavior: "smooth", block: "nearest" });
      } catch (err) { out.append(el("p", "msg err", "Correction impossible : " + err.message + ". Le QCM nécessite la connexion au serveur.")); go.disabled = false; }
    };
    box.append(form, out); return box;
  }

  /* ---------- glossaire ---------- */
  function glossary() { setTitle("Glossaire"); app.replaceChildren(); const s = el("section", "m-head"); s.append(crumb({ t: "Formation", href: "#/" }, { t: "Glossaire" }), el("h1", "", "Glossaire")); const dl = el("dl", "gl"); [...C.glossary].sort((a, b) => a.t.localeCompare(b.t, "fr")).forEach((g) => { dl.append(el("dt", "", g.t), el("dd", "", g.d)); }); s.append(dl); app.append(s); }
  function notFound() { setTitle("Introuvable"); app.replaceChildren(); const s = el("section", "m-head"); s.append(el("h1", "", "Page introuvable")); const a = el("a", "btn", "Retour à la formation"); a.href = "#/"; s.append(a); app.append(s); }

  /* ---------- exercices ---------- */
  const rng = (seed) => { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h += 0x6D2B79F5; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  function blob(r, cx, cy, rx, ry) { const n = 14, P = []; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, k = 1 + (r() - .5) * .3; P.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); } const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; let d = "M" + m(P[n - 1], P[0]).map((v) => v.toFixed(1)); for (let i = 0; i < n; i++) { const e = m(P[i], P[(i + 1) % n]); d += `Q${P[i][0].toFixed(1)},${P[i][1].toFixed(1)} ${e[0].toFixed(1)},${e[1].toFixed(1)}`; } return d + "Z"; }
  function exGrid(box) {
    box.append(el("h4", "", "Exercice : lire et placer une référence de grille"), el("p", "fine", "Chaque carreau fait 1 km. Les lignes verticales sont numérotées 30 à 40 (Est), les horizontales 60 à 70 (Nord). Format à 6 chiffres : trois chiffres pour l'Est, trois pour le Nord."));
    const info = el("p", "exq"), form = el("form", "exf"), fb = el("p", "fb"), score = el("p", "fine");
    const eIn = field({ type: "text", inputMode: "numeric", maxLength: 3, placeholder: "Est ex. 347", "aria-label": "Est, trois chiffres" }), nIn = field({ type: "text", inputMode: "numeric", maxLength: 3, placeholder: "Nord ex. 628", "aria-label": "Nord, trois chiffres" });
    const ok = el("button", "btn sm", "Valider"), nw = el("button", "btn ghost sm", "Nouvelle question"); ok.type = "submit"; nw.type = "button"; form.append(eIn, nIn, ok, nw);
    const W = 660, X0 = 30, K = 60, svg = sv("svg", { viewBox: `0 0 ${W} ${W}`, class: "exmap", role: "img", "aria-label": "Carte d'exercice quadrillée" });
    let st = null, good = 0, tot = 0, dyn = null;
    const px = (e) => X0 + (e - 300) / 10 * K, py = (n) => X0 + (700 - n) / 10 * K;
    function draw(seed) {
      svg.replaceChildren(); const r = rng(seed); svg.append(sv("rect", { x: X0, y: X0, width: 10 * K, height: 10 * K, class: "bgp" }));
      for (let i = 0; i < 3; i++) { const cx = X0 + 60 + r() * 480, cy = X0 + 60 + r() * 480; for (let k = 1; k <= 4; k++) svg.append(sv("path", { class: "ct", d: blob(r, cx, cy, k * 26, k * 20) })); }
      for (let i = 0; i < 3; i++) svg.append(sv("path", { class: "fo", d: blob(r, X0 + 60 + r() * 480, X0 + 60 + r() * 480, 40 + r() * 30, 30 + r() * 25) }));
      let x = X0 + r() * 600, y = X0, d = `M${x.toFixed(0)},${y}`; for (let i = 0; i < 6; i++) { x = Math.max(X0, Math.min(X0 + 600, x + (r() - .5) * 140)); y += 100; d += `L${x.toFixed(0)},${Math.min(y, X0 + 600)}`; } svg.append(sv("path", { class: "st", d }));
      for (let i = 0; i <= 10; i++) { const a = X0 + i * K; svg.append(sv("path", { class: "gr", d: `M${a},${X0}V${X0 + 600}M${X0},${a}H${X0 + 600}` })); svg.append(sv("text", { class: "gl", x: a, y: X0 - 8, "text-anchor": "middle" }, String(30 + i)), sv("text", { class: "gl", x: X0 - 6, y: X0 + 600 - i * K + 4, "text-anchor": "end" }, String(60 + i))); }
      dyn = sv("g"); svg.append(dyn);
    }
    const NAMES = [["le pont", "du pont"], ["la chapelle", "de la chapelle"], ["la ferme", "de la ferme"], ["le col", "du col"], ["la source", "de la source"], ["le sommet", "du sommet"], ["le gué", "du gué"], ["le pylône", "du pylône"]];
    function ask() {
      const seed = Math.random().toString(36).slice(2); draw(seed); fb.textContent = ""; fb.className = "fb"; eIn.value = nIn.value = "";
      const r = rng(seed + "q"), mode = r() < .5 ? "read" : "plot", pts = []; const names = NAMES.map((n) => [r(), n]).sort((a, b) => a[0] - b[0]).slice(0, 3).map((a) => a[1]);
      names.forEach((n) => { const e = 305 + Math.floor(r() * 90), no = 605 + Math.floor(r() * 90); pts.push({ n: n[0], de: n[1], e, no }); });
      const t = pts[0];
      if (mode === "read") { pts.forEach((p) => { dyn.append(sv("circle", { cx: px(p.e / 1), cy: py(p.no / 1), r: 5, class: "poi" })); const lab = sv("text", { class: "pl", x: px(p.e) + 8, y: py(p.no) + 4 }, p.n); dyn.append(lab); }); info.textContent = `Donnez la référence à 6 chiffres ${t.de} (point cerclé en rouge).`; const tgt = dyn.children[0]; tgt.setAttribute("class", "poi tgt"); eIn.hidden = nIn.hidden = false; ok.hidden = false; }
      else { info.textContent = `Cliquez sur la carte à la position ${t.e} ${t.no}.`; eIn.hidden = nIn.hidden = true; ok.hidden = true; }
      st = { mode, t, done: false };
    }
    const reveal = (good_) => { tot++; if (good_) good++; score.textContent = `Score : ${good}/${tot}`; st.done = true; };
    form.onsubmit = (e) => { e.preventDefault(); if (!st || st.done || st.mode !== "read") return; const e1 = +eIn.value, n1 = +nIn.value; if (!/^\d{3}$/.test(eIn.value) || !/^\d{3}$/.test(nIn.value)) { fb.textContent = "Saisissez trois chiffres pour l'Est et trois pour le Nord."; fb.className = "fb err"; return; } const g = Math.abs(e1 - st.t.e) <= 1 && Math.abs(n1 - st.t.no) <= 1; fb.textContent = g ? `Correct : ${st.t.e} ${st.t.no}.` : `Pas tout à fait. La référence était ${st.t.e} ${st.t.no}. Rappel : lire d'abord vers la droite (Est), puis vers le haut (Nord).`; fb.className = "fb " + (g ? "ok" : "err"); reveal(g); };
    svg.addEventListener("click", (ev) => { if (!st || st.done || st.mode !== "plot") return; const b = svg.getBoundingClientRect(), x = (ev.clientX - b.left) / b.width * W, y = (ev.clientY - b.top) / b.height * W, e = 300 + (x - X0) / K * 10, no = 700 - (y - X0) / K * 10; const dist = Math.hypot(e - st.t.e, no - st.t.no) / 10; const g = dist <= 0.16; dyn.append(sv("circle", { cx: px(st.t.e), cy: py(st.t.no), r: 6, class: "poi tgt" }), sv("circle", { cx: x, cy: y, r: 4, class: "clk" })); fb.textContent = g ? "Bien placé." : `Écart d'environ ${Math.round(dist * 1000)} m. La bonne position est le cercle rouge.`; fb.className = "fb " + (g ? "ok" : "err"); reveal(g); });
    nw.onclick = ask; box.append(svg, info, form, fb, score); ask();
  }
  function exAzimuth(box) {
    box.append(el("h4", "", "Exercice : azimuts"), el("p", "fine", "Le nord est en haut. Les azimuts se mesurent dans le sens des aiguilles d'une montre."));
    const info = el("p", "exq"), form = el("form", "exf"), fb = el("p", "fb"), score = el("p", "fine"), inp = field({ type: "text", inputMode: "numeric", maxLength: 3, placeholder: "degrés", "aria-label": "Réponse en degrés" });
    const ok = el("button", "btn sm", "Valider"), nw = el("button", "btn ghost sm", "Nouvelle question"); ok.type = "submit"; nw.type = "button"; form.append(inp, ok, nw);
    const svg = sv("svg", { viewBox: "0 0 260 260", class: "exdial", role: "img", "aria-label": "Cadran d'azimut" }), c = 130, R = 100;
    const pt = (a, r) => [c + Math.sin(a * Math.PI / 180) * r, c - Math.cos(a * Math.PI / 180) * r]; let st, good = 0, tot = 0;
    svg.append(sv("circle", { cx: c, cy: c, r: R, class: "dial" })); for (let a = 0; a < 360; a += 10) { const [x1, y1] = pt(a, R), [x2, y2] = pt(a, R - (a % 90 === 0 ? 14 : a % 30 === 0 ? 9 : 5)); svg.append(sv("path", { class: "tk", d: `M${x1.toFixed(1)},${y1.toFixed(1)}L${x2.toFixed(1)},${y2.toFixed(1)}` })); }
    [["N", 0], ["E", 90], ["S", 180], ["O", 270]].forEach(([t, a]) => { const [x, y] = pt(a, R + 16); svg.append(sv("text", { class: "gl big", x, y: y + 5, "text-anchor": "middle" }, t)); });
    const dyn = sv("g"); svg.append(dyn, sv("circle", { cx: c, cy: c, r: 4, class: "me" }));
    function ask() {
      dyn.replaceChildren(); fb.textContent = ""; fb.className = "fb"; inp.value = ""; const a = 5 * Math.floor(Math.random() * 72), t = Math.floor(Math.random() * 3);
      if (t === 0) { const [x, y] = pt(a, R - 10); dyn.append(sv("path", { class: "ray", d: `M${c},${c}L${x.toFixed(1)},${y.toFixed(1)}` }), sv("circle", { cx: x, cy: y, r: 7, class: "poi tgt" })); info.textContent = "Quel est l'azimut du point rouge, vu depuis vous (centre) ? (± 3° accepté)"; st = { ans: a, tol: 3, why: `L'azimut est ${a}°.` }; }
      else if (t === 1) { info.textContent = `Un repère est à l'azimut ${a}°. Quel est le contre-azimut ?`; const [x, y] = pt(a, R - 10); dyn.append(sv("path", { class: "ray", d: `M${c},${c}L${x.toFixed(1)},${y.toFixed(1)}` }), sv("circle", { cx: x, cy: y, r: 7, class: "poi" })); st = { ans: (a + 180) % 360, tol: 0, why: `Contre-azimut = azimut ${a < 180 ? "+" : "−"} 180° = ${(a + 180) % 360}°.` }; }
      else { const d = 1 + Math.floor(Math.random() * 9), est = Math.random() < .5; info.textContent = `Sur la carte, vous mesurez un azimut de ${a}° ; la déclinaison est ${est ? "Est" : "Ouest"} de ${d}°. Quel azimut magnétique réglez-vous sur la boussole ?`; st = { ans: (est ? a - d + 360 : a + d) % 360, tol: 0, why: est ? `Déclinaison Est : on soustrait (${a} − ${d}).` : `Déclinaison Ouest : on ajoute (${a} + ${d}).` }; }
      st.done = false; inp.focus();
    }
    form.onsubmit = (e) => { e.preventDefault(); if (st.done) return; if (!/^\d{1,3}$/.test(inp.value)) { fb.textContent = "Saisissez un nombre de degrés."; fb.className = "fb err"; return; } const v = +inp.value, d = Math.min(Math.abs(v - st.ans), 360 - Math.abs(v - st.ans)), g = d <= st.tol; fb.textContent = (g ? "Correct. " : "Pas tout à fait. ") + st.why; fb.className = "fb " + (g ? "ok" : "err"); st.done = true; tot++; if (g) good++; score.textContent = `Score : ${good}/${tot}`; };
    nw.onclick = ask; box.append(svg, info, form, fb, score); ask();
  }

  /* ---------- examen ---------- */
  const XK = "tmw_exam";
  const xload = () => { try { return JSON.parse(sessionStorage.getItem(XK) || "null"); } catch { return null; } };
  const xsave = (x) => { try { x ? sessionStorage.setItem(XK, JSON.stringify(x)) : sessionStorage.removeItem(XK); } catch { /* ignoré */ } };
  let timer = null;
  function examView() {
    setTitle("Examen final"); clearInterval(timer); app.replaceChildren(); const x = xload();
    if (x && Date.now() < x.start + (C.exam.minutes + 4) * 60e3) return examRun(x);
    xsave(null);
    const s = el("section", "m-head head-split"); const xt = el("div"); xt.append(crumb({ t: "Formation", href: "#/" }, { t: "Examen final" }), el("h1", "", "Examen final")); s.append(xt, ill("cert")); s.__t = xt;
    const l = el("ul", "rules"); [`${C.exam.questions} questions : ${C.exam.per_track} sur la lecture de carte, ${C.exam.per_track} sur la survie, tirées au sort et dans un ordre propre à chaque tentative.`, `${C.exam.minutes} minutes. Une fois lancé, le chronomètre ne s'arrête pas.`, `Réussite : ${pctTxt(C.exam.pass)} au total et au moins ${pctTxt(C.exam.pass_track)} dans chacun des deux parcours. Mention à partir de ${pctTxt(C.exam.mention)}.`, "Aucune aide : sans cours, sans moteur de recherche. L'attestation n'a de valeur que si vous l'avez gagnée.", "Le nom de votre compte sera imprimé sur l'attestation. Il n'est pas vérifié par rapport à une pièce d'identité.", "En cas d'échec, vous voyez les modules à revoir, pas les corrigés, puis vous pouvez recommencer avec un autre tirage."].forEach((t) => l.append(el("li", "", t))); s.append(l);
    if (!U) { const bn = el("aside", "call warn"); bn.append(el("b", "", "Compte requis"), el("p", "", "L'examen est réservé aux comptes : l'attestation est établie à votre nom et rattachée à votre progression. Créer un compte est gratuit."));
      const a = el("a", "btn", "Créer un compte ou se connecter"); a.href = "#/compte"; a.onclick = () => { afterLogin = "#/examen"; }; bn.append(a); s.append(bn); app.append(s); return; }
    if (U.need_verified && !U.verified) { s.append(verifyBanner()); app.append(s); return; }
    if (!U.eligible) { const bn = el("aside", "call warn"); bn.append(el("b", "", "Il reste des QCM à valider"), el("p", "", `Validez le QCM de chaque module (70 % minimum) avant de passer l'examen. Restants : ${U.missing.length}.`)); const ul = el("ul"); U.missing.forEach((id) => { const m = mod(id), li = el("li"), a = el("a", "", `${id.toUpperCase()} — ${m ? m.title : id}`); a.href = "#/m/" + id; li.append(a); ul.append(li); }); bn.append(ul); s.append(bn); app.append(s); return; }
    const f = el("div", "namef"), go = el("button", "btn", "Démarrer l'examen"), msg = el("p", "msg"); go.type = "button";
    f.append(el("p", "", `L'attestation sera établie au nom de « ${U.name} ». Pour le corriger, modifiez-le dans votre compte avant de démarrer.`), go, msg);
    go.onclick = async () => { go.disabled = true; msg.textContent = ""; try { const r = await api("exam/start", {}); const ex = { token: r.token, name: r.name, questions: r.questions, answers: {}, start: Date.now(), i: 0 }; xsave(ex); examRun(ex); } catch (err) { msg.textContent = err.message; msg.className = "msg err"; go.disabled = false; } };
    s.append(f); app.append(s);
  }
  function examRun(x) {
    clearInterval(timer); app.replaceChildren(); const Q = x.questions, deadline = x.start + C.exam.minutes * 60e3; let sending = false;
    const head = el("section", "xhead"), tm = el("span", "timer"), cnt = el("span", "count"); head.append(el("b", "", "Examen — " + x.name), cnt, tm); app.append(head);
    const nav = el("div", "qnav"); nav.setAttribute("role", "group"); nav.setAttribute("aria-label", "Navigation entre les questions"); const body = el("div", "xq"), ctrl = el("div", "xctrl"), res = el("div", "xres"); app.append(nav, body, ctrl, res);
    const tick = () => { const left = Math.max(0, deadline - Date.now()), m = Math.floor(left / 60000), s = Math.floor(left % 60000 / 1000); tm.textContent = `${m}:${String(s).padStart(2, "0")}`; tm.classList.toggle("low", left < 5 * 60e3); if (left <= 0 && !sending) send(); };
    function show() {
      const q = Q[x.i]; body.replaceChildren(); const f = qBlock(q, x.i + 1, "x-"); const a = x.answers[q.id] || []; f.querySelectorAll("input").forEach((i) => { i.checked = a.includes(+i.value); i.onchange = () => { x.answers[q.id] = picked(f); xsave(x); mark(); }; }); body.append(el("p", "fine", `Question ${x.i + 1} sur ${Q.length}`), f);
      nav.querySelectorAll("button").forEach((b, i) => b.classList.toggle("cur", i === x.i)); prev.disabled = x.i === 0; nxt.disabled = x.i === Q.length - 1;
    }
    function mark() { const n = Q.filter((q) => (x.answers[q.id] || []).length).length; cnt.textContent = `${n}/${Q.length} répondues`; nav.querySelectorAll("button").forEach((b, i) => b.classList.toggle("done", (x.answers[Q[i].id] || []).length > 0)); }
    Q.forEach((q, i) => { const b = el("button", "", String(i + 1)); b.type = "button"; b.onclick = () => { x.i = i; xsave(x); show(); }; nav.append(b); });
    const prev = el("button", "btn ghost sm", "← Précédente"), nxt = el("button", "btn ghost sm", "Suivante →"), fin = el("button", "btn sm", "Terminer et envoyer"); [prev, nxt, fin].forEach((b) => (b.type = "button")); ctrl.append(prev, nxt, fin);
    prev.onclick = () => { x.i--; xsave(x); show(); }; nxt.onclick = () => { x.i++; xsave(x); show(); };
    let armed = false; fin.onclick = () => { const miss = Q.filter((q) => !(x.answers[q.id] || []).length).length; if (miss && !armed) { armed = true; fin.textContent = `${miss} sans réponse — confirmer l'envoi`; return; } send(); };
    async function send() {
      sending = true; clearInterval(timer); fin.disabled = prev.disabled = nxt.disabled = true; res.replaceChildren(el("p", "", "Correction en cours…"));
      try { const r = await api("exam/submit", { token: x.token, answers: x.answers }); xsave(null); result(r); } catch (err) { sending = false; fin.disabled = false; res.replaceChildren(el("p", "msg err", err.message + (err.status === 410 || err.status === 409 ? " Retournez à l'accueil de l'examen." : " Vos réponses sont conservées, réessayez.")));  if (err.status === 410 || err.status === 409) { xsave(null); const a = el("a", "btn", "Nouvel examen"); a.href = "#/examen"; a.onclick = () => setTimeout(examView, 0); res.append(a); } }
    }
    mark(); show(); tick(); timer = setInterval(tick, 1000); window.scrollTo(0, 0);
  }
  function result(r) {
    app.replaceChildren(); setTitle("Résultat"); const s = el("section", "m-head result " + (r.pass ? "ok" : "ko"));
    s.append(el("span", "tag-mgrs", r.pass ? "RÉUSSITE" : "NON VALIDÉ"), el("h1", "", r.pass ? (r.mention ? "Réussi avec mention" : "Examen réussi") : "Examen non validé"), el("p", "lede", `Score global : ${r.got}/${r.total} (${pctTxt(r.pct)}). Lecture de carte : ${pctTxt(r.carte)} · Survie : ${pctTxt(r.survie)}. Seuils : ${pctTxt(r.need)} au total et ${pctTxt(r.need_track)} par parcours.`));
    if (r.pass && r.cert) { s.append(el("p", "fine", "Numéro d'attestation : " + r.cert + ". Notez-le : il permet à quiconque de vérifier votre attestation.")); const pdf = el("a", "btn", "Télécharger mon attestation (PDF)"); pdf.href = "../api/mooc/cert/" + r.cert + ".pdf"; pdf.setAttribute("download", ""); const a = el("a", "btn ghost", "Voir l'attestation en ligne"); a.href = "#/attestation/" + r.cert; const row = el("p", "cta"); row.append(pdf, a); s.append(row); fetch("../api/mooc/session", { credentials: "same-origin" }).then((x) => x.json()).then((j) => j.user && fromServer(j.user)); }
    else { s.append(el("h3", "", "Modules à revoir en priorité")); const l = el("ul", "review"); r.review.slice(0, 6).forEach((m) => { const li = el("li"), a = el("a", "", m.title); a.href = "#/m/" + m.id; li.append(a, el("span", "fine", ` — ${m.score}/${m.total}`)); l.append(li); }); s.append(l); const b = el("a", "btn", "Recommencer un examen"); b.href = "#/examen"; b.onclick = () => setTimeout(examView, 0); s.append(b); }
    app.append(s); window.scrollTo(0, 0);
  }

  /* ---------- attestation ---------- */
  async function certView(id) {
    setTitle("Attestation"); app.replaceChildren(); app.append(el("p", "loading", "Vérification…"));
    let v; try { v = await (await fetch("../api/mooc/verify/" + encodeURIComponent(id))).json(); } catch { v = null; }
    app.replaceChildren();
    if (!v) { const s = el("section", "m-head"); s.append(el("h1", "", "Vérification impossible"), el("p", "lede", "Le serveur n'a pas répondu. Réessayez plus tard.")); return app.append(s); }
    if (v.error) { const s = el("section", "m-head"); s.append(el("h1", "", "Vérification"), el("p", "lede", v.error)); return app.append(s); }
    if (!v.id) { const s = el("section", "m-head"); s.append(crumb({ t: "Formation", href: "#/" }, { t: "Vérification" }), el("h1", "", "Attestation introuvable"), el("p", "lede", "Aucune attestation ne porte ce numéro. Vérifiez la saisie (format TXF-XXXX-XXXX-XXXX).")); const a = el("a", "btn", "Retour"); a.href = "#/"; s.append(a); return app.append(s); }
    const tools = el("div", "ctools"); const dl = el("a", "btn sm", "Télécharger le PDF"); dl.href = "../api/mooc/cert/" + encodeURIComponent(v.id) + ".pdf"; dl.setAttribute("download", ""); const pr = el("button", "btn ghost sm", "Imprimer"); pr.type = "button"; pr.onclick = () => window.print(); const bk = el("a", "btn ghost sm", "← Formation"); bk.href = "#/"; tools.append(dl, pr, bk);
    const status = el("p", "vstat " + (v.valid ? "ok" : "ko"), v.valid ? "✓ Attestation authentique, délivrée par ce serveur TACTX." : "✗ Cette attestation a été révoquée."); app.append(tools, status);
    const paper = el("section", "cert"); paper.setAttribute("aria-label", "Attestation de réussite");
    const top = el("div", "ct-top"); const mk = el("img"); mk.src = "../brand/tactx-mark.svg"; mk.alt = ""; top.append(mk, el("span", "ct-brand", "TACTX FIELD"), el("span", "ct-ver", "Cours v" + v.version)); paper.append(top, el("p", "ct-k", "ATTESTATION DE RÉUSSITE"), el("h1", "ct-t", "Lecture de carte et survie"), el("p", "ct-s", "Il est attesté que"), el("p", "ct-n", v.name), el("p", "ct-s", `a réussi l'examen final de la formation TACTX Field, parcours « Lecture de carte (militaire et outdoor) » et « Survie en milieu naturel »${v.mention ? ", avec mention" : ""}.`));
    const sc = el("div", "ct-sc"); [["Score global", pctTxt(v.pct)], ["Lecture de carte", pctTxt(v.carte)], ["Survie", pctTxt(v.survie)], ["Mention", v.mention ? "Oui" : "—"]].forEach(([a, b]) => { const d = el("div"); d.append(el("b", "", b), el("span", "", a)); sc.append(d); }); paper.append(sc);
    const foot = el("div", "ct-foot"), meta = el("div"); meta.append(el("p", "", "Délivrée le " + v.date), el("p", "ct-id", "N° " + v.id), el("p", "ct-d", "Vérification : " + location.origin + location.pathname + "#/attestation/" + v.id + ". Formation d'initiation, non diplômante : elle ne constitue ni un diplôme d'État ni une qualification professionnelle.")); const qr = el("div", "ct-qr"); try { const q = qrcode(0, "M"); q.addData(location.origin + location.pathname + "#/attestation/" + v.id); q.make(); const n = q.getModuleCount(), g = sv("svg", { viewBox: `0 0 ${n} ${n}`, "shape-rendering": "crispEdges", role: "img", "aria-label": "QR code de vérification" }); let d = ""; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c},${r}h1v1h-1z`; g.append(sv("path", { d })); qr.append(g); } catch { /* sans QR */ } foot.append(meta, qr); paper.append(foot);
    if (!v.valid) paper.classList.add("revoked"); app.append(paper);
  }


  /* ---------- compte ---------- */
  const lbl = (txt, input) => { const l = el("label", "fld"); l.append(el("span", "", txt), input); return l; };
  const done = (me) => { fromServer(me); const next = afterLogin || "#/"; afterLogin = ""; if (location.hash === next || (next === "#/" && !location.hash)) route(); else location.hash = next; };
  async function pushLocal() { const loc = load(), read = {}; Object.keys(loc.read).forEach((k) => (read[k] = 1)); if (Object.keys(read).length) { try { return await api("progress", { read }, "PUT"); } catch { /* ignoré */ } } return null; }
  function verifyBanner() {
    const bn = el("aside", "call warn"), msg = el("p", "fine"), b = el("button", "btn sm", "Renvoyer le lien de confirmation"); b.type = "button";
    bn.append(el("b", "", "Adresse e-mail non confirmée"), el("p", "", `Un lien de confirmation a été envoyé à ${U.email}.` + (U.need_verified ? " Il faut le suivre pour passer l'examen final." : "")), b, msg);
    b.onclick = async () => { b.disabled = true; try { const r = await api("verify/send", {}); msg.textContent = r.sent ? "Lien renvoyé : vérifiez votre boîte de réception (et les courriers indésirables)." : "Adresse déjà confirmée."; } catch (err) { msg.textContent = err.message; b.disabled = false; } };
    return bn;
  }
  /* mot de passe oublié, réinitialisation et confirmation d'adresse : pages ouvertes depuis les liens envoyés par e-mail (le jeton est dans le fragment d'URL : il n'atteint ni les journaux ni les en-têtes Referer) */
  function plain(title, ...nodes) { setTitle(title); clearInterval(timer); app.replaceChildren(); const s = el("section", "m-head"); s.append(crumb({ t: "Formation", href: "#/" }, { t: title }), el("h1", "", title), ...nodes); app.append(s); return s; }
  function forgotView() {
    if (!MAIL) return plain("Mot de passe oublié", el("p", "lede", "La réinitialisation par e-mail n'est pas configurée sur ce serveur : contactez l'administrateur du site."));
    const f = el("form", "acct-form"), e = field({ type: "email", name: "email", autocomplete: "email", required: true }), m = el("p", "msg"), b = Object.assign(el("button", "btn", "Envoyer le lien"), { type: "submit" });
    f.append(lbl("Adresse e-mail du compte", e), b, m); f.onsubmit = async (ev) => { ev.preventDefault(); b.disabled = true; m.textContent = ""; try { await api("password/forgot", { email: e.value }); m.textContent = "Si un compte existe pour cette adresse, un e-mail vient d'être envoyé (valable 1 heure). Pensez à vérifier les courriers indésirables."; m.className = "msg ok"; } catch (err) { m.textContent = err.message; m.className = "msg err"; b.disabled = false; } };
    plain("Mot de passe oublié", el("p", "lede", "Indiquez l'adresse de votre compte : nous vous envoyons un lien pour choisir un nouveau mot de passe."), f);
  }
  function resetView(token) {
    const f = el("form", "acct-form"), p = field({ type: "password", name: "password", autocomplete: "new-password", required: true, minLength: 10 }), m = el("p", "msg"), b = Object.assign(el("button", "btn", "Enregistrer le mot de passe"), { type: "submit" });
    f.append(lbl("Nouveau mot de passe (10 caractères minimum)", p), b, m);
    f.onsubmit = async (ev) => { ev.preventDefault(); b.disabled = true; m.textContent = ""; try { await api("password/reset", { token, password: p.value }); history.replaceState(null, "", "#/compte"); const a = el("a", "btn", "Se connecter"); a.href = "#/compte"; f.replaceChildren(el("p", "msg ok", "Mot de passe modifié. Vous pouvez vous connecter."), a); } catch (err) { m.textContent = err.message; m.className = "msg err"; b.disabled = false; } };
    plain("Nouveau mot de passe", f);
  }
  async function verifyMail(token) {
    const s = plain("Confirmation de l'adresse e-mail", el("p", "lede", "Vérification…"));
    try { await api("verify/confirm", { token }); try { const j = await (await fetch("../api/mooc/session", { credentials: "same-origin" })).json(); if (j.user) fromServer(j.user); } catch { /* ignoré */ } history.replaceState(null, "", "#/compte"); const a = el("a", "btn", "Continuer"); a.href = "#/"; s.lastChild.replaceWith(el("p", "lede", "Adresse e-mail confirmée. Merci !"), a); }
    catch (err) { s.lastChild.replaceWith(el("p", "msg err", err.message)); }
  }
  function accountView() {
    setTitle("Mon compte"); clearInterval(timer); app.replaceChildren(); const s = el("section", "m-head");
    s.append(crumb({ t: "Formation", href: "#/" }, { t: "Compte" }));
    if (!U) {
      s.append(el("h1", "", "Votre compte"), el("p", "lede", "Enregistrez votre progression sur le serveur, retrouvez-la sur tous vos appareils, passez l'examen final et recevez votre attestation en PDF."));
      const grid = el("div", "acct-grid"), f1 = el("form", "acct-form"), f2 = el("form", "acct-form"), m1 = el("p", "msg"), m2 = el("p", "msg");
      const e1 = field({ type: "email", name: "email", autocomplete: "email", required: true }), p1 = field({ type: "password", name: "password", autocomplete: "current-password", required: true });
      f1.append(el("h2", "", "Connexion"), lbl("Adresse e-mail", e1), lbl("Mot de passe", p1), Object.assign(el("button", "btn", "Se connecter"), { type: "submit" }), m1, ...(MAIL ? [(() => { const a = el("a", "fine", "Mot de passe oublié ?"); a.href = "#/oubli"; return a; })()] : []));
      f1.onsubmit = async (e) => { e.preventDefault(); m1.textContent = ""; try { const me = await api("login", { email: e1.value, password: p1.value }); fromServer(me); const m2 = await pushLocal(); done(m2 || me); } catch (err) { m1.textContent = err.message; m1.className = "msg err"; } };
      const n2 = field({ type: "text", name: "name", autocomplete: "name", required: true, maxLength: 80, placeholder: "Prénom Nom" }), e2 = field({ type: "email", name: "email", autocomplete: "email", required: true }), p2 = field({ type: "password", name: "password", autocomplete: "new-password", required: true, minLength: 10 });
      f2.append(el("h2", "", "Créer un compte"), lbl("Nom complet (imprimé sur l'attestation)", n2), lbl("Adresse e-mail", e2), lbl("Mot de passe (10 caractères minimum)", p2), Object.assign(el("button", "btn", "Créer mon compte"), { type: "submit" }), m2);
      f2.onsubmit = async (e) => { e.preventDefault(); m2.textContent = ""; try { const me = await api("register", { name: n2.value, email: e2.value, password: p2.value }); fromServer(me); const up = await pushLocal(); done(up || me); } catch (err) { m2.textContent = err.message; m2.className = "msg err"; } };
      grid.append(f1, f2); s.append(grid, el("p", "fine", (MAIL ? "Un e-mail de confirmation vous est envoyé à l'inscription ; il permet aussi de réinitialiser votre mot de passe en cas d'oubli. " : "Aucun e-mail n'est envoyé et l'adresse n'est pas vérifiée : elle sert d'identifiant. En cas d'oubli du mot de passe, contactez l'administrateur du site pour le réinitialiser. ") + "Données conservées : nom, adresse, progression et attestations ; suppression possible à tout moment depuis ce formulaire. Les progrès déjà faits sur cet appareil sont repris à la connexion."));
      app.append(s); return;
    }
    const total = C.modules.reduce((n, m) => n + m.lessons.length, 0), read = C.modules.reduce((n, m) => n + lessonsRead(m), 0), passed = C.modules.filter((m) => S.quiz[m.id] && S.quiz[m.id].pass).length;
    s.append(el("h1", "", U.name), el("p", "lede", `${U.email} · inscrit le ${U.created}`));
    if (U.mail && !U.verified) s.append(verifyBanner());
    const k = el("div", "figs"); [[`${passed}/${C.modules.length}`, "QCM validés"], [`${read}/${total}`, "leçons lues"], [U.eligible ? "Oui" : "Non", "prêt pour l'examen"]].forEach(([a, b]) => { const d = el("div"); d.append(el("b", "", a), el("span", "", b)); k.append(d); }); s.append(k);
    const ctas = el("p", "cta"), ex = el("a", "btn" + (U.eligible ? "" : " ghost"), U.eligible ? "Passer l'examen final" : "Voir ce qu'il reste à valider"); ex.href = "#/examen"; const co = el("a", "btn ghost", "Retour à la formation"); co.href = "#/"; ctas.append(ex, co); s.append(ctas);
    s.append(el("h2", "sub", "Mes attestations")); if (!U.certs.length) s.append(el("p", "fine", "Aucune attestation pour l'instant. Elle est délivrée à la réussite de l'examen final."));
    U.certs.forEach((c) => { const r = el("div", "certrow"), a = el("a", "", `${c.id} · ${c.date} · ${Math.round(c.pct * 100)} %${c.mention ? " (mention)" : ""}${c.revoked ? " · révoquée" : ""}`); a.href = "#/attestation/" + c.id; r.append(a); if (!c.revoked) { const d = el("a", "btn sm", "PDF"); d.href = "../api/mooc/cert/" + c.id + ".pdf"; d.setAttribute("download", ""); r.append(d); } s.append(r); });
    const row = el("div", "acct-grid"), fn = el("form", "acct-form"), fp = el("form", "acct-form"), mn = el("p", "msg"), mp = el("p", "msg");
    const nn = field({ type: "text", maxLength: 80, required: true, value: U.name, autocomplete: "name" });
    fn.append(el("h2", "sub", "Nom sur l'attestation"), lbl("Nom complet", nn), Object.assign(el("button", "btn ghost sm", "Enregistrer"), { type: "submit" }), mn);
    fn.onsubmit = async (e) => { e.preventDefault(); try { fromServer(await api("profile", { name: nn.value }, "PUT")); mn.textContent = "Nom enregistré."; mn.className = "msg ok"; } catch (err) { mn.textContent = err.message; mn.className = "msg err"; } };
    const pc = field({ type: "password", required: true, autocomplete: "current-password" }), pn = field({ type: "password", required: true, minLength: 10, autocomplete: "new-password" });
    fp.append(el("h2", "sub", "Mot de passe"), lbl("Mot de passe actuel", pc), lbl("Nouveau (10 caractères minimum)", pn), Object.assign(el("button", "btn ghost sm", "Changer"), { type: "submit" }), mp);
    fp.onsubmit = async (e) => { e.preventDefault(); try { await api("password", { current: pc.value, next: pn.value }); pc.value = pn.value = ""; mp.textContent = "Mot de passe modifié."; mp.className = "msg ok"; } catch (err) { mp.textContent = err.message; mp.className = "msg err"; } };
    row.append(fn, fp); s.append(row);
    const out = el("button", "btn ghost", "Se déconnecter"); out.type = "button"; out.onclick = async () => { try { await api("logout", {}); } catch { /* ignoré */ } U = null; S = load(); xsave(null); refreshAcct(); location.hash = "#/"; route(); }; s.append(el("p", "cta"), out);
    const del = el("details", "danger"), df = el("form", "acct-form"), dm = el("p", "msg"), dp = field({ type: "password", required: true, autocomplete: "current-password" }), dc = field({ type: "checkbox" });
    df.append(el("p", "fine", "La suppression efface votre compte et votre progression. Vos attestations déjà délivrées restent vérifiables, sauf si vous cochez la case ci-dessous."), lbl("Mot de passe", dp), (() => { const l = el("label", "chk"); l.append(dc, el("span", "", "Supprimer aussi mes attestations")); return l; })(), Object.assign(el("button", "btn ghost sm", "Supprimer définitivement mon compte"), { type: "submit" }), dm);
    df.onsubmit = async (e) => { e.preventDefault(); try { await api("account/delete", { password: dp.value, with_certs: dc.checked }); U = null; S = load(); xsave(null); refreshAcct(); location.hash = "#/"; route(); } catch (err) { dm.textContent = err.message; dm.className = "msg err"; } };
    del.append(el("summary", "", "Supprimer mon compte"), df); s.append(del); app.append(s);
  }

  /* ---------- routeur ---------- */
  function route() {
    clearInterval(timer); const h = location.hash.replace(/^#\/?/, "").split("/"), a = h[0], b = decodeURIComponent(h[1] || "");
    if (!C) return; if (!a) home(); else if (a === "m") moduleView(b); else if (a === "examen") examView(); else if (a === "attestation") certView(b); else if (a === "compte") accountView(); else if (a === "glossaire") glossary(); else if (a === "oubli") forgotView(); else if (a === "reinit") resetView(b); else if (a === "verifier") verifyMail(b); else notFound();
    if (a !== "m") window.scrollTo(0, 0);
  }
  { const sel = $("lang"); if (sel) { sel.value = LANG; sel.addEventListener("change", () => { try { localStorage.setItem("tmw_lang", sel.value); } catch { /* ignoré */ } setTimeout(() => location.reload(), 400); }); } }
  (async () => {
    try { try { C = await (await fetch("../api/mooc/course" + (LANG === "en" ? "?lang=en" : ""))).json(); if (!C.modules) throw 0; } catch { C = await (await fetch(LANG === "en" ? "course.en.json" : "course.json")).json(); } } catch { app.replaceChildren(el("p", "msg err", "Impossible de charger le cours.")); return; }
    try { const r = await fetch("../api/mooc/session", { credentials: "same-origin" }), j = r.ok ? await r.json() : {}; MAIL = !!j.mail; if (j.user) fromServer(j.user); else refreshAcct(); } catch { refreshAcct(); }
    window.addEventListener("hashchange", route); route();
  })();
})();
