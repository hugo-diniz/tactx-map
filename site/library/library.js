/* Bibliothèque TACTX MW : recherche (métadonnées + texte intégral des PDF déposés), étiquettes, thèmes et carte mentale SVG. Aucun innerHTML avec des données : tout passe par le DOM. */
(function () {
  const T = {
    fr: { nav_mooc: "Formation", nav_context: "Contexte", nav_solution: "Solution", nav_history: "Histoire", nav_library: "Bibliothèque", nav_contact: "Contact", nav_more: "Plus", nav_open: "Ouvrir la carte →", nav_goals: "Objectifs", nav_timeline: "Calendrier", nav_budget: "Budget", nav_team: "Équipe", nav_risks: "Risques", nav_notes: "Nouveautés", brandpage: "Charte graphique", admin: "Administration",
      title: "Bibliothèque", lead: "Publications sur la survie, l'orientation, la montagne, l'infanterie et l'artillerie. Cherchez par mot, filtrez par thème et par étiquette, ou explorez la carte mentale.", f_search: "Recherche", f_theme: "Thèmes", f_tags: "Étiquettes", reset: "Réinitialiser les filtres", ph: "Mot, titre, étiquette…",
      v_map: "Mindmap", v_list: "Liste", fav: "Favori", faved: "Favori", mine: "Mon espace", mine_fav: "Mes favoris", recent: "Ouverts récemment", mine_in: "Connectez-vous pour retrouver vos favoris sur tous vos appareils.", m_theme: "Par thème", m_tag: "Par étiquette", more: "Toutes les étiquettes", less: "Moins d'étiquettes", n1: "document", nn: "documents", of: "sur", none: "Aucun document ne correspond. Essayez moins de mots ou retirez un filtre.",
      hint: "Cliquez un thème, une étiquette ou un document. Survolez un nœud pour voir ses liens.", open: "Ouvrir le PDF", local: "Copie locale", src: "Source", hosted: "Hébergé ici", pages: "pages", lang: "Langue", licence: "Licence", en: "anglais", fr: "français", de: "allemand", es: "espagnol", it: "italien", other: "autre",
      ft: "Recherche aussi dans le texte intégral des documents déposés (OCR compris).", ftn: "Le texte intégral n'est consultable que pour les documents déposés sur ce serveur. Les publications du catalogue sont recherchées par titre, description et étiquettes.", page: "p.", passages: "Passages trouvés", close: "Fermer", root: "Bibliothèque", notes: "Les PDF restent chez leur éditeur d'origine ; cette page ne contient que des fiches et des liens, sauf pour les documents déposés sur ce serveur.", sel: "Ouvrir la fiche" },
    en: { nav_mooc: "Course", nav_context: "Context", nav_solution: "Solution", nav_history: "History", nav_library: "Library", nav_contact: "Contact", nav_more: "More", nav_open: "Open the map →", nav_goals: "Goals", nav_timeline: "Timeline", nav_budget: "Budget", nav_team: "Team", nav_risks: "Risks", nav_notes: "What's new", brandpage: "Brand guidelines", admin: "Administration",
      title: "Library", lead: "Publications on survival, navigation, mountain, infantry and artillery. Search by word, filter by theme and tag, or explore the mind map.", f_search: "Search", f_theme: "Themes", f_tags: "Tags", reset: "Reset filters", ph: "Word, title, tag…",
      v_map: "Mind map", v_list: "List", fav: "Favourite", faved: "Favourite", mine: "My space", mine_fav: "My favourites", recent: "Recently opened", mine_in: "Sign in to find your favourites on all your devices.", m_theme: "By theme", m_tag: "By tag", more: "All tags", less: "Fewer tags", n1: "document", nn: "documents", of: "of", none: "No document matches. Try fewer words or remove a filter.",
      hint: "Click a theme, a tag or a document. Hover a node to see its links.", open: "Open the PDF", local: "Local copy", src: "Source", hosted: "Hosted here", pages: "pages", lang: "Language", licence: "Licence", en: "English", fr: "French", de: "German", es: "Spanish", it: "Italian", other: "other",
      ft: "Also searches the full text of uploaded documents (OCR included).", ftn: "Full text is searchable only for documents uploaded to this server. Catalogue publications are searched by title, description and tags.", page: "p.", passages: "Matching passages", close: "Close", root: "Library", notes: "PDFs stay with their original publisher; this page only holds entries and links, except for documents uploaded to this server.", sel: "Open entry" } };
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, $ = (id) => document.getElementById(id), NS = "http://www.w3.org/2000/svg";
  const sv = (t, a = {}, x) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (x != null) e.textContent = x; return e; };
  let lang; try { lang = localStorage.getItem("tmw_lang"); } catch { /* ignoré */ } lang = lang === "en" || lang === "fr" ? lang : /^fr/i.test(navigator.language || "fr") ? "fr" : "en";
  const tx = (x) => (x && typeof x === "object" ? (x[lang] || x.fr || x.en || "") : x == null ? "" : String(x)), L = () => T[lang];
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const LF = new Map(), LH = [], S = { fav: false, q: "", theme: null, tags: new Set(), view: "list", mode: "theme", sel: null, allTags: false };
  let D = { themes: [], tagsC: {}, tagsU: {}, docs: [] }, FT = new Map(), AV = {}, hasUploads = false;
  const safeUrl = (u) => /^(https:\/\/|\.\.\/api\/|\.\.\/library\/files\/)/.test(u || "") ? u : "";

  /* ---------- données ---------- */
  const themeLabel = (id) => { const t = D.themes.find((x) => x.id === id); return t ? tx(t.label) : String(id).replace(/-/g, " "); };
  const tagLabel = (id) => (D.tagsC[id] ? tx(D.tagsC[id]) : D.tagsU[id] || id);
  const tIndex = (id) => Math.max(0, D.themes.findIndex((t) => t.id === id));
  const hay = (d) => norm([d.pub, d.title, tx(d.short), d.short && d.short.fr, d.short && d.short.en, d.d && d.d.fr, d.d && d.d.en, d.org, d.year, themeLabel(d.theme), ...d.tags.map((t) => (D.tagsC[t] ? D.tagsC[t].fr + " " + D.tagsC[t].en : tagLabel(t)))].join(" "));
  const qOk = (d) => { const toks = norm(S.q).split(/\s+/).filter(Boolean); return !toks.length || FT.has(d.id) || toks.every((t) => hay(d).includes(t)); };
  const pass = (d, o = {}) => qOk(d) && (!S.fav || LF.has(d.title)) && (o.noTheme || !S.theme || d.theme === S.theme) && (o.noTags || [...S.tags].every((t) => d.tags.includes(t)));
  const shown = () => D.docs.filter((d) => pass(d));

  /* ---------- fiche ---------- */
  function marked(snip) { const p = el("span", "snip"); String(snip || "").split(/(\[\[.*?\]\])/).forEach((s) => { if (/^\[\[.*\]\]$/.test(s)) p.append(el("mark", "", s.slice(2, -2))); else if (s) p.append(s); }); return p; }
  /* favoris et historique : enregistrés dans le compte (ou dans ce navigateur si l'on n'est pas connecté) */
  async function mine() { if (!window.TMW) return; try { const [f, h] = await Promise.all([TMW.list("lib-fav"), TMW.list("lib-hist")]); LF.clear(); f.forEach((x) => LF.set(x.title, x.id)); LH.length = 0; LH.push(...h.slice(0, 6)); } catch { /* hors ligne */ } }
  async function toggleFav(d) { try { if (LF.has(d.title)) await TMW.remove("lib-fav", LF.get(d.title)); else await TMW.add("lib-fav", { title: d.title }); } catch (e) { $("note").textContent = e.message; } await mine(); update(true); }
  function noteOpen(d) { if (window.TMW) TMW.add("lib-hist", { title: d.title }).then(mine).then(() => update(true)).catch(() => {}); }
  function mineBox() {
    const box = $("mine"); if (!box) return; box.hidden = !window.TMW; if (!window.TMW) return; const Lx = L(), fb = $("minefav"), rc = $("recent"); box.querySelector("h2").textContent = Lx.mine;
    fb.replaceChildren(); fb.append(chip("★ " + Lx.mine_fav, LF.size, S.fav, () => { S.fav = !S.fav; update(); }, null, !LF.size && !S.fav));
    rc.replaceChildren(); if (LH.length) { rc.append(el("h3", "", Lx.recent)); LH.forEach((x) => { const b = el("button", "linkish", x.title); b.type = "button"; b.onclick = () => { S.q = x.title; $("q").value = x.title; fulltext(); }; rc.append(b); }); }
    $("minein").hidden = !!(TMW.user); $("minein").textContent = Lx.mine_in;
  }
  function card(d, big) {
    const tc = `var(--th${tIndex(d.theme) % 5})`, root = el(big ? "div" : "li", big ? "" : "res"); root.style.setProperty("--tc", tc); const main = el("div"), act = el("div", "act");
    main.append(el("div", "pub", [d.pub, d.year].filter(Boolean).join(" · ")), el(big ? "h2" : "h3", "", d.title), el("p", "", tx(d.d)));
    const tg = el("div", "tg"); for (const t of d.tags) { const b = el("button", "", tagLabel(t)); b.type = "button"; b.onclick = () => { S.tags.has(t) ? S.tags.delete(t) : S.tags.add(t); update(); }; tg.append(b); } main.append(tg);
    const meta = [themeLabel(d.theme), d.org, d.pages ? d.pages + " " + L().pages : "", L().lang + " : " + (L()[d.lang] || d.lang), tx(d.licence)].filter(Boolean); main.append(el("div", "meta2", meta.join(" · ")));
    const hits = FT.get(d.id); if (hits) { const h = el("div", "meta2"); h.append(el("strong", "", L().passages + " : ")); hits.hits.forEach((x) => { const a = el("a", "", L().page + x.page); a.href = safeUrl(d.url) + "#page=" + x.page; a.target = "_blank"; a.rel = "noopener noreferrer"; h.append(el("br"), a, " ", marked(x.snippet)); }); main.append(h); }
    const u = safeUrl(d.url); if (u) { const a = el("a", "btn sm", d.source === "upload" ? L().open : L().src + " · " + L().open); a.href = u; a.target = "_blank"; a.rel = "noopener noreferrer"; a.addEventListener("click", () => noteOpen(d)); act.append(a); }
    if (window.TMW) { const on = LF.has(d.title), fb = el("button", "btn sm ghost fav", (on ? "★ " : "☆ ") + L().fav); fb.type = "button"; fb.setAttribute("aria-pressed", String(on)); fb.onclick = () => toggleFav(d); act.append(fb); }
    if (AV[d.id]) { const a = el("a", "btn sm ghost", L().local + " (" + Math.round(AV[d.id].size / 1048576 * 10) / 10 + " Mo)"); a.href = "files/" + encodeURIComponent(d.id) + ".pdf"; a.target = "_blank"; a.rel = "noopener noreferrer"; act.append(a); }
    if (d.host) act.append(el("span", "meta2", (d.source === "upload" ? L().hosted : d.host)));
    root.append(main, act); if (big) { root.className = "res"; const wrap = el("div"); wrap.style.setProperty("--tc", tc); wrap.append(root); return wrap; } return root;
  }
  /* ---------- carte mentale ---------- */
  const rnd = (seed) => { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1000) / 1000; }; };
  const wob = (cx, cy, rx, ry, seed, amp) => { const r = rnd(seed), n = 14, off = r() * 6.28, P = []; for (let i = 0; i < n; i++) { const a = off + i / n * 6.2832, k = 1 + (r() - .5) * amp / 36; P.push([cx + Math.cos(a) * rx * k + (r() - .5) * amp * .5, cy + Math.sin(a) * ry * k + (r() - .5) * amp * .5]); } const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; let d = "M" + m(P[n - 1], P[0]).map((v) => v.toFixed(1)).join(","); for (let i = 0; i < n; i++) { const c = P[i], e = m(P[i], P[(i + 1) % n]); d += `Q${c[0].toFixed(1)},${c[1].toFixed(1)} ${e[0].toFixed(1)},${e[1].toFixed(1)}`; } return d + "Z"; };
  const wrap = (s, max) => { const w = String(s).split(/\s+/), out = []; let cur = ""; for (const x of w) { if ((cur + " " + x).trim().length > max && cur) { out.push(cur); cur = x; } else cur = (cur + " " + x).trim(); } if (cur) out.push(cur); return out.slice(0, 3); };
  const REG = [];
  function node(svg, o) {
    const lines = o.lines, cw = { root: 8.4, theme: 8, doc: 6.3, tag: 6.8 }[o.cls] || 6.3, lh = o.cls === "tag" ? 13 : 15;
    const w = Math.max(...lines.map((l) => l.length)) * cw, hw = Math.max(o.minRx ? o.minRx * .8 : 30, w / 2 + (o.cls === "tag" ? 8 : 12)), hh = lines.length * lh / 2 + (o.cls === "tag" ? 5 : 8) + (o.no ? 6 : 0);
    const g = sv("g", { class: "nd " + o.cls + (o.on ? " on" : "") + (o.sel ? " sel" : ""), tabindex: 0, role: "button", "aria-label": o.aria || lines.join(" "), "aria-pressed": o.pressed == null ? "false" : String(o.pressed) }); g.style.setProperty("--tc", o.color || "var(--tx)");
    g.append(sv("rect", { class: "o", x: (o.x - hw).toFixed(1), y: (o.y - hh).toFixed(1), width: (hw * 2).toFixed(1), height: (hh * 2).toFixed(1), rx: 2 }));
    if (o.cls === "root" || o.cls === "theme") g.append(sv("path", { class: "o2", d: `M${o.x - hw - 5},${o.y - hh + 8}v-8h8M${o.x + hw + 5},${o.y - hh + 8}v-8h-8M${o.x - hw - 5},${o.y + hh - 8}v8h8M${o.x + hw + 5},${o.y + hh - 8}v8h-8` }));
    const t = sv("text", { x: o.x, y: o.y - (lines.length - 1) * lh / 2 + 4 + (o.no ? 6 : 0) }); lines.forEach((l, i) => t.append(sv("tspan", { x: o.x, dy: i ? lh : 0, class: o.ref && i === 0 ? "ref" : "" }, l))); g.append(t);
    if (o.no) g.append(sv("text", { class: "no", x: o.x - hw + 7, y: o.y - hh + 11 }, o.no));
    const go = () => o.click && o.click(); g.addEventListener("click", go); g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    const rec = { g, id: o.id, rel: new Set(o.rel || []) }; REG.push(rec); g.addEventListener("pointerenter", () => hover(rec)); g.addEventListener("pointerleave", () => hover(null)); g.addEventListener("focus", () => hover(rec)); g.addEventListener("blur", () => hover(null));
    if (o.dim) g.classList.add("dim"); svg.append(g); return rec;
  }
  function backdrop(svg) {
    const g = sv("g", { class: "bgm", "aria-hidden": "true" });
    for (let x = 100; x < 1000; x += 100) { g.append(sv("path", { class: "gr", d: `M${x},0V640` })); g.append(sv("text", { class: "gl", x: x + 4, y: 12 }, String(x / 100 + 30))); }
    for (let y = 100; y < 640; y += 100) { g.append(sv("path", { class: "gr", d: `M0,${y}H1000` })); g.append(sv("text", { class: "gl", x: 4, y: y - 4 }, String(60 + y / 100))); }
    [[120, 80], [200, 130], [285, 180], [370, 232], [455, 284], [540, 336]].forEach(([rx, ry], i) => g.append(sv("path", { class: "ct" + (i % 3 === 2 ? " ix" : ""), d: wob(500, 320, rx * 1.1, ry * 1.1, "ct" + i, 9 + i * 2) })));
    svg.append(g);
  }
  function hover(r) { REG.forEach((n) => n.g.classList.toggle("dim2", !!r && n !== r && !r.rel.has(n.id))); document.querySelectorAll("#mm .lk").forEach((l) => l.classList.toggle("dim2", !!r && !(l.dataset.a === r.id || l.dataset.b === r.id))); }
  const link = (svg, a, b, p, q, color, fine, dim) => { const l = sv("path", { class: "lk" + (fine ? " fine" : "") + (dim ? " dim" : ""), d: `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${q[0].toFixed(1)},${q[1].toFixed(1)}`, "data-a": a, "data-b": b }); l.style.setProperty("--tc", color); svg.append(l); };
  function drawMap() {
    const svg = $("mm"); svg.replaceChildren(); REG.length = 0; backdrop(svg); const cx = 500, cy = 320, C = (d) => `var(--th${tIndex(d.theme) % 5})`; const docs = D.docs, ok = new Set(docs.filter((d) => pass(d)).map((d) => d.id)), links = [], nodes = [];
    if (!docs.length) return;
    const dl = (d) => [...(d.pub ? [d.pub.length > 18 ? d.pub.slice(0, 17) + "…" : d.pub] : []), ...wrap(tx(d.short) || d.title, 17).slice(0, d.pub ? 2 : 3)];
    if (S.mode === "theme") {
      const th = D.themes.filter((t) => docs.some((d) => d.theme === t.id) || t.id !== "autres"), n = th.length; links.push([cx, cy]);
      th.forEach((t, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n, p = [cx + 215 * Math.cos(a), cy + 135 * Math.sin(a)], col = `var(--th${tIndex(t.id) % 5})`, ds = docs.filter((d) => d.theme === t.id), step = Math.min(.4, 1.0 / Math.max(1, ds.length)), live = ds.some((d) => ok.has(d.id)) || (!S.q && !S.tags.size && !S.theme);
        link(svg, "root", "t:" + t.id, [cx, cy], p, col, false, !live);
        ds.forEach((d, k) => { const b = a + (k - (ds.length - 1) / 2) * step, q = [cx + 405 * Math.cos(b), cy + 255 * Math.sin(b)]; link(svg, "t:" + t.id, d.id, p, q, col, false, !ok.has(d.id)); nodes.push({ cls: "doc", id: d.id, x: q[0], y: q[1], lines: dl(d), color: col, dim: !ok.has(d.id), sel: S.sel === d.id, rel: ["t:" + t.id, ...d.tags.map((x) => "g:" + x)], click: () => { S.sel = S.sel === d.id ? null : d.id; update(); }, aria: d.title, ref: !!d.pub, minRx: 52 }); });
        nodes.push({ cls: "theme", id: "t:" + t.id, x: p[0], y: p[1], lines: wrap(tx(t.label), 14).map((x) => x.toUpperCase()), no: String(i + 1).padStart(2, "0"), color: col, dim: !live, pressed: S.theme === t.id, rel: ["root", ...ds.map((d) => d.id)], click: () => { S.theme = S.theme === t.id ? null : t.id; update(); }, minRx: 46 }); });
      nodes.push({ cls: "root", id: "root", x: cx, y: cy, lines: [String(L().root).toUpperCase()], color: "var(--acc)", rel: th.map((t) => "t:" + t.id), click: () => { S.theme = null; S.tags.clear(); S.q = ""; $("q").value = ""; update(); }, minRx: 70 });
    } else {
      const N = docs.length, order = [...docs].sort((a, b) => tIndex(a.theme) - tIndex(b.theme)), ang = new Map(order.map((d, i) => [d.id, -Math.PI / 2 + (i + .5) * 2 * Math.PI / N])), tg = new Map();
      docs.forEach((d) => d.tags.forEach((t) => { if (!tg.has(t)) tg.set(t, []); tg.get(t).push(d); }));
      const tl = [...tg.entries()].map(([t, ds]) => ({ t, ds, a: Math.atan2(ds.reduce((s, d) => s + Math.sin(ang.get(d.id)), 0), ds.reduce((s, d) => s + Math.cos(ang.get(d.id)), 0)) })).sort((x, y) => x.a - y.a), M = tl.length, shift = tl.length ? tl[0].a : 0;
      tl.forEach((o, i) => { o.p = [cx + 425 * Math.cos(shift + i * 2 * Math.PI / M), cy + 272 * Math.sin(shift + i * 2 * Math.PI / M)]; });
      for (const o of tl) for (const d of o.ds) { const a = ang.get(d.id), q = [cx + 175 * Math.cos(a), cy + 118 * Math.sin(a)]; link(svg, "g:" + o.t, d.id, o.p, q, C(d), true, !ok.has(d.id)); }
      for (const o of tl) { const live = o.ds.some((d) => ok.has(d.id)); nodes.push({ cls: "tag", id: "g:" + o.t, x: o.p[0], y: o.p[1], lines: ["#" + tagLabel(o.t)], color: "var(--mut)", dim: !live, on: S.tags.has(o.t), pressed: S.tags.has(o.t), rel: o.ds.map((d) => d.id), click: () => { S.tags.has(o.t) ? S.tags.delete(o.t) : S.tags.add(o.t); update(); }, minRx: 24 }); }
      for (const d of docs) { const a = ang.get(d.id); nodes.push({ cls: "doc", id: d.id, x: cx + 175 * Math.cos(a), y: cy + 118 * Math.sin(a), lines: dl(d), color: C(d), dim: !ok.has(d.id), sel: S.sel === d.id, rel: d.tags.map((x) => "g:" + x), click: () => { S.sel = S.sel === d.id ? null : d.id; update(); }, aria: d.title, ref: !!d.pub, minRx: 50 }); }
    }
    nodes.sort((a, b) => ({ root: 3, theme: 2, doc: 1, tag: 0 }[a.cls] - { root: 3, theme: 2, doc: 1, tag: 0 }[b.cls])).reverse().forEach((o) => node(svg, o));
  }
  /* ---------- rendu général ---------- */
  function chip(label, count, pressed, onclick, color, zero) { const b = el("button", "chip2" + (zero ? " zero" : "")); b.type = "button"; b.setAttribute("aria-pressed", String(pressed)); if (color) { b.style.setProperty("--tc", color); b.append(el("i")); } b.append(label, " ", el("small", "", String(count))); b.onclick = onclick; return b; }
  function sidebar() {
    const th = $("themes"), tg = $("tags"); th.replaceChildren(); tg.replaceChildren();
    for (const t of D.themes) { const n = D.docs.filter((d) => d.theme === t.id && pass(d, { noTheme: true })).length, all = D.docs.some((d) => d.theme === t.id); if (!all && t.id === "autres") continue; th.append(chip(tx(t.label), n, S.theme === t.id, () => { S.theme = S.theme === t.id ? null : t.id; update(); }, `var(--th${tIndex(t.id) % 5})`, n === 0)); }
    const cnt = new Map(); D.docs.filter((d) => pass(d, { noTags: true })).forEach((d) => d.tags.forEach((t) => cnt.set(t, (cnt.get(t) || 0) + 1))); S.tags.forEach((t) => { if (!cnt.has(t)) cnt.set(t, 0); });
    const all = [...new Set(D.docs.flatMap((d) => d.tags))], list = all.map((t) => [t, cnt.get(t) || 0]).sort((a, b) => (S.tags.has(b[0]) - S.tags.has(a[0])) || b[1] - a[1] || tagLabel(a[0]).localeCompare(tagLabel(b[0]), lang)), lim = S.allTags ? list.length : 14;
    list.slice(0, lim).forEach(([t, n]) => tg.append(chip(tagLabel(t), n, S.tags.has(t), () => { S.tags.has(t) ? S.tags.delete(t) : S.tags.add(t); update(); }, null, n === 0 && !S.tags.has(t))));
    const mb = $("moretags"); mb.hidden = list.length <= 14; mb.textContent = S.allTags ? L().less : L().more; mb.onclick = () => { S.allTags = !S.allTags; sidebar(); };
    const dl = $("sugg"); dl.replaceChildren(...[...new Set([...all.map(tagLabel), ...D.docs.map((d) => d.pub).filter(Boolean)])].map((v) => { const o = el("option"); o.value = v; return o; }));
  }
  function update(skipHash) {
    const list = shown(), L_ = L(); $("count").textContent = `${list.length} ${list.length === 1 ? L_.n1 : L_.nn} ${L_.of} ${D.docs.length}`;
    $("reset").hidden = !(S.q || S.theme || S.tags.size || S.fav); mineBox(); $("qx").hidden = !S.q;
    document.querySelectorAll("#viewseg button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === S.view))); document.querySelectorAll("#modeseg button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.m === S.mode))); $("modeseg").hidden = S.view !== "map";
    $("mapbox").hidden = S.view !== "map"; $("list").hidden = S.view !== "list"; sidebar();
    if (S.view === "map") drawMap();
    const det = $("detail"), d = S.sel && D.docs.find((x) => x.id === S.sel); det.hidden = !(d && S.view === "map"); if (!det.hidden) { det.replaceChildren(card(d, true)); const c = el("button", "reset", L_.close); c.type = "button"; c.onclick = () => { S.sel = null; update(); }; det.append(c); }
    const ol = $("list"); ol.replaceChildren(); if (S.view === "list") { if (!list.length) ol.append(el("li", "empty2", L_.none)); else { const o = [...list].sort((a, b) => (b.year || 0) - (a.year || 0)); if (S.q) o.sort((a, b) => (FT.has(b.id) - FT.has(a.id))); o.forEach((x) => ol.append(card(x))); } } else if (!list.length) { $("count").textContent += " — " + L_.none; }
    if (!skipHash) { const h = new URLSearchParams(); if (S.q) h.set("q", S.q); if (S.theme) h.set("theme", S.theme); if (S.tags.size) h.set("tags", [...S.tags].join(",")); if (S.sel) h.set("d", S.sel); if (S.view !== "list") h.set("v", S.view); if (S.mode !== "theme") h.set("m", S.mode); try { history.replaceState(null, "", h.toString() ? "#" + h : location.pathname + location.search); } catch { /* ignoré */ } }
  }
  function strings() {
    const Lx = L(); document.documentElement.lang = lang; document.querySelectorAll("[data-i]").forEach((e) => { if (Lx[e.dataset.i] != null) e.textContent = Lx[e.dataset.i]; }); $("q").placeholder = Lx.ph; $("hint").textContent = Lx.hint; $("note").textContent = Lx.notes; $("ftnote").textContent = hasUploads ? Lx.ft : Lx.ftn; $("lang").value = lang; document.title = Lx.title + " — TACTX MW"; if (window.tmwTheme) window.tmwTheme.sync();
  }
  /* ---------- démarrage ---------- */
  let timer = 0; async function fulltext() { const q = S.q.trim(); if (!hasUploads || q.length < 2) { FT = new Map(); return update(); } try { const r = await fetch("../api/library/search?q=" + encodeURIComponent(q)); FT = new Map((r.ok ? await r.json() : []).map((h) => [h.id, h])); } catch { FT = new Map(); } update(); }
  $("q").addEventListener("input", (e) => { S.q = e.target.value; clearTimeout(timer); timer = setTimeout(fulltext, 220); update(true); });
  $("qx").onclick = () => { S.q = ""; $("q").value = ""; FT = new Map(); update(); $("q").focus(); };
  $("reset").onclick = () => { S.fav = false; S.q = ""; S.theme = null; S.tags.clear(); S.sel = null; $("q").value = ""; FT = new Map(); update(); };
  document.querySelectorAll("#viewseg button").forEach((b) => (b.onclick = () => { S.view = b.dataset.v; update(); })); document.querySelectorAll("#modeseg button").forEach((b) => (b.onclick = () => { S.mode = b.dataset.m; update(); }));
  $("lang").onchange = (e) => { lang = e.target.value; try { localStorage.setItem("tmw_lang", lang); } catch { /* ignoré */ } strings(); update(); };
  const jget = (u) => fetch(u).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u))));
  function applyHash() { const h = new URLSearchParams(location.hash.slice(1)); S.q = h.get("q") || ""; S.theme = h.get("theme") || null; S.tags = new Set((h.get("tags") || "").split(",").filter(Boolean)); S.sel = h.get("d") || null; S.view = h.get("v") === "map" ? "map" : "list"; S.mode = h.get("m") === "tag" ? "tag" : "theme"; $("q").value = S.q; }
  window.addEventListener("hashchange", () => { applyHash(); fulltext(); });
  (async function () {
    const cat = await jget("../api/content").catch(() => jget("../content.default.json")), up = await jget("../api/library").catch(() => ({ docs: [], tags: {} })), av = await jget("available.json").catch(() => ({}));
    const c = cat.catalog || { themes: [], tags: [], docs: [] }; D.themes = [...c.themes]; D.tagsC = Object.fromEntries(c.tags.map((t) => [t.id, t.label])); D.tagsU = up.tags || {}; AV = av || {};
    const udocs = (up.docs || []).map((d) => ({ ...d, url: "../" + d.url, tags: d.tags || [] })); hasUploads = udocs.length > 0; D.docs = [...c.docs.map((d) => ({ ...d, source: "catalog", tags: d.tags || [] })), ...udocs];
    for (const d of D.docs) if (!D.themes.some((t) => t.id === d.theme)) D.themes.push({ id: d.theme, label: { fr: d.theme === "autres" ? "Autres" : d.theme.replace(/-/g, " "), en: d.theme === "autres" ? "Other" : d.theme.replace(/-/g, " ") } });
    applyHash();
    if (window.TMW) { await Promise.race([TMW.ready, new Promise((r) => setTimeout(r, 1500))]); await mine(); if (!location.hash && TMW.prefs && TMW.prefs.lib_view === "mind") S.view = "map"; TMW.on((w) => { if (w === "session") mine().then(() => update(true)); }); }
    strings(); if (S.q) await fulltext(); else update(true);
  })().catch(() => { $("count").textContent = "—"; $("note").textContent = L().none; });
})();

;document.addEventListener("keydown", (e) => { if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test((e.target.tagName || ""))) { e.preventDefault(); const q = document.getElementById("q"); if (q) q.focus(); } else if (e.key === "Escape" && document.activeElement && document.activeElement.id === "q") { document.activeElement.blur(); } });
