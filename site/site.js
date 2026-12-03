/* Page de présentation TACTX MW : sections pilotées par le contenu (API /api/content, repli content.default.json), fonctions, échelles, notes de version (API /api/notes) et formulaire de contact. Aucun innerHTML avec des données : tout passe par textContent. */
(function () {
  const T = {
    fr: { nav_project: "Projet", nav_features: "Fonctions", nav_scales: "Échelles", nav_notes: "Nouveautés", nav_open: "Ouvrir la carte →", eyebrow: "Outils cartographiques tactiques · auto-hébergés",
      lead: "Des cartes topographiques précises, prêtes à imprimer, au bon format et à la bonne échelle : grille MGRS, courbes de niveau, relief, exports Garmin et ATAK. Sur votre machine, sans compte, et utilisables même hors ligne.",
      cta_open: "Ouvrir TACTX MAP →", cta_notes: "Voir les nouveautés", cta_features: "Fonctions", h_project: "Le projet", p_project: "TACTX MW regroupe les outils de travail cartographique du projet. Le premier module est TACTX MAP.",
      map_desc: "Générateur de cartes topographiques imprimables en PDF. Choisissez vos pages sur la carte, réglez l'échelle, le papier, les couches et l'encre, puis exportez en PDF, KMZ Garmin ou KMZ ATAK. Chaque page porte son cartouche : barres d'échelle, angle G–M, référence MGRS et QR de partage.",
      st_scales: "échelles, du 1:5K au 1:250K", st_paper: "formats : Letter, A4, A3", st_layers: "couches au choix", st_lang: "interface et feuilles bilingues",
      h_features: "Fonctions", p_features: "Tout ce qu'il faut pour préparer des cartes papier et numériques fiables.", h_scales: "Échelles", p_scales: "Des plans de ville aux cartes stratégiques, avec grille, courbes et barres d'échelle adaptées à chaque échelle.",
      t_use: "Emploi", t_page: "Page A4", t_grid: "Grille", h_notes: "Nouveautés", p_notes: "Les notes de mise à jour du projet, de la plus récente à la plus ancienne.", loading: "Chargement…", empty: "Aucune note publiée pour le moment.", err: "Impossible de charger les notes pour le moment.",
      foot_data: "Données : contributeurs OpenStreetMap, OpenMapTiles, OpenFreeMap, AWS Terrain Tiles, FEMA, OpenSeaMap.", admin: "Administration", all: "Tout", pinned: "Épinglé",
      cat: { new: "Nouveau", improvement: "Amélioration", fix: "Correctif", security: "Sécurité", info: "Info" }, months: "janv.,févr.,mars,avr.,mai,juin,juil.,août,sept.,oct.,nov.,déc.".split(","),
      grid: { 100: "100 m", 1000: "1 km", 10000: "10 km" },
      use: { 5000: "Urbain : bâtiments, îlots", 10000: "Urbain : plan de ville", 15000: "Course d'orientation", 24000: "USGS 7,5′", 25000: "Armée française / IGN TOP 25, tactique OTAN", 48000: "USGS", 50000: "Armée française / tactique OTAN", 100000: "Armée française / opératif OTAN", 200000: "Opératif / régional", 250000: "OTAN JOG / stratégique" },
      feat: [["Cartes PDF à l'échelle exacte", "Letter, A4 ou A3, portrait ou paysage, avec une barre de contrôle de 100 mm pour vérifier l'impression."], ["Grille MGRS", "Lignes et numéros de grille, notation secondaire UTM ou lat/lon, angle G–M avec la déclinaison WMM2025."], ["Relief et courbes", "Ombrage doux ou net, courbes de niveau avec équidistance adaptée à chaque échelle."], ["Pages sur mesure", "Choix des pages à la souris, cadre d'export visible, aimantation aux voisines, un jeu par échelle et par papier."],
        ["Garmin et ATAK", "Export KMZ Garmin Custom Maps ou KMZ d'images géoréférencées pour ATAK."], ["Hors ligne", "Cache local des tuiles et enregistrement d'une zone : la carte reste utilisable sans réseau."], ["GPX / KML", "Importez vos traces et points : dessinés sur la carte et le PDF, avec une liste MGRS au mètre."], ["Mesure et outils", "Distance, gisements de grille et magnétique (degrés et mils), règle, romer et rapporteur à imprimer."],
        ["Quatre encres", "Couleur, noir et blanc, Éco pour économiser l'encre, Nuit en carte sombre."], ["Bâtiments en détail", "Bâtiments gris foncé, contour fin aux échelles urbaines, vue 3D."], ["Légende et guides", "Légende complète, guide d'impression et guide du relief, en français ou en anglais."], ["Auto-hébergé", "Un conteneur Docker, sur votre machine. Aucun compte, aucune télémétrie."]] },
    en: { nav_project: "Project", nav_features: "Features", nav_scales: "Scales", nav_notes: "What's new", nav_open: "Open the map →", eyebrow: "Tactical mapping tools · self-hosted",
      lead: "Accurate, print-ready topographic maps at the right size and scale: MGRS grid, contours, terrain, Garmin and ATAK exports. On your own machine, no account, and usable offline.",
      cta_open: "Open TACTX MAP →", cta_notes: "See what's new", cta_features: "Features", h_project: "The project", p_project: "TACTX MW brings together the project's mapping tools. The first module is TACTX MAP.",
      map_desc: "Printable topographic map generator. Pick your pages on the map, set the scale, paper, layers and ink, then export a PDF, Garmin KMZ or ATAK KMZ. Every page carries its collar: scale bars, G–M angle, MGRS reference and a share QR code.",
      st_scales: "scales, from 1:5K to 1:250K", st_paper: "formats: Letter, A4, A3", st_layers: "layers to choose from", st_lang: "bilingual interface and sheets",
      h_features: "Features", p_features: "Everything needed to prepare reliable paper and digital maps.", h_scales: "Scales", p_scales: "From city plans to strategic maps, with grid, contours and scale bars matched to each scale.",
      t_use: "Use", t_page: "A4 page", t_grid: "Grid", h_notes: "What's new", p_notes: "The project's update notes, newest first.", loading: "Loading…", empty: "No notes published yet.", err: "Could not load the notes right now.",
      foot_data: "Data: OpenStreetMap contributors, OpenMapTiles, OpenFreeMap, AWS Terrain Tiles, FEMA, OpenSeaMap.", admin: "Administration", all: "All", pinned: "Pinned",
      cat: { new: "New", improvement: "Improvement", fix: "Fix", security: "Security", info: "Info" }, months: "Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec".split(","),
      grid: { 100: "100 m", 1000: "1 km", 10000: "10 km" },
      use: { 5000: "Urban: buildings, blocks", 10000: "Urban: city plan", 15000: "Orienteering", 24000: "USGS 7.5′", 25000: "French army / IGN TOP 25, NATO tactical", 48000: "USGS", 50000: "French army / NATO tactical", 100000: "French army / NATO operational", 200000: "Operational / regional", 250000: "NATO JOG / strategic" },
      feat: [["Exact-scale PDF maps", "Letter, A4 or A3, portrait or landscape, with a 100 mm check bar to verify your print."], ["MGRS grid", "Grid lines and numbers, UTM or lat/lon secondary notation, G–M angle with WMM2025 declination."], ["Terrain and contours", "Soft or sharp hillshade, contour lines with an interval matched to each scale."], ["Custom pages", "Pick pages with the mouse, visible export frame, snapping to neighbours, one set per scale and paper."],
        ["Garmin and ATAK", "Export Garmin Custom Maps KMZ or georeferenced-image KMZ for ATAK."], ["Offline", "Local tile cache and area saving: the map stays usable without a network."], ["GPX / KML", "Import tracks and points: drawn on the map and PDF, with a 1 m MGRS list."], ["Measure and tools", "Distance, grid and magnetic bearings (degrees and mils), printable ruler, romer and protractor."],
        ["Four inks", "Colour, black and white, Eco to save ink, Night as a dark map."], ["Buildings in detail", "Dark-grey buildings, fine outlines at urban scales, 3D view."], ["Legend and guides", "Full legend, printing guide and terrain guide, in French or English."], ["Self-hosted", "One Docker container on your machine. No account, no telemetry."]] }
  };
  const U = {
    fr: { nav_mooc: "Formation", s_mooc: "Formation", h_mooc: "Une formation, de la carte à la survie", mooc_lead: "Un parcours gratuit en 14 modules : lecture de carte militaire et outdoor (échelles, relief, MGRS, boussole, navigation), puis survie en milieu naturel (abri, eau, feu, alerte, secourisme, dangers). Exercices interactifs, QCM corrigés, examen final et attestation vérifiable.", mooc_f1: "modules", mooc_f2: "leçons", mooc_f3: "questions", mooc_f4: "questions à l'examen final", mooc_open: "Commencer la formation →", mooc_exam: "Passer l'examen", nav_more: "Plus", lib_open: "Ouvrir la bibliothèque →", nav_history: "Histoire", nav_library: "Bibliothèque", s_history: "Histoire", s_library: "Bibliothèque", h_history: "Cinq mille ans de cartes militaires", h_library: "La bibliothèque de PDF", h_libr: "Principes", lib_cta: "Proposer un document", soon: "À venir", nav_context: "Contexte", nav_goals: "Objectifs", nav_solution: "Solution", nav_timeline: "Calendrier", nav_budget: "Budget", nav_team: "Équipe", nav_risks: "Risques", nav_contact: "Contact", brandpage: "Charte graphique",
      s_hero: "Résumé", s_context: "Contexte", s_goals: "Objectifs", s_solution: "Solution", s_timeline: "Calendrier", s_budget: "Budget", s_team: "Équipe", s_risks: "Risques", s_notes: "Nouveautés", s_contact: "Contact",
      h_context: "Le besoin, concrètement", p_context: "Pourquoi une carte papier maîtrisée reste indispensable, et ce que les retours du terrain ont déjà changé.", h_facts: "Chiffres clés", h_feedback: "Retours du terrain",
      h_goals: "Objectifs et périmètre", p_goals: "Des buts mesurables, et une frontière claire entre ce que fait TACTX et ce qu'il ne fait pas.", h_in: "Inclus", h_out: "Exclu",
      h_solution: "Solution et livrables", p_solution: "Comment on produit une carte, et ce qui est déjà livré ou reste à valider.", h_deliv: "Livrables", h_how: "Fonctionnement", h_features: "Fonctions", h_scales: "Échelles",
      h_timeline: "Calendrier et étapes clés", p_timeline: "Les phases réalisées et à venir. Les dates en attente sont à fixer avec le porteur du projet.", delivery: "Date de livraison :",
      h_budget: "Budget et financement", p_budget: "Coûts, modèle économique et besoin de financement.", t_item: "Poste", t_amount: "Montant", t_note: "Détail", h_model: "Modèle économique", h_need: "Plan de financement",
      h_team: "Équipe et partenaires", p_team: "Qui porte le projet, et sur quelles briques ouvertes il s'appuie.", h_members: "Équipe", h_partners: "Partenaires et sources",
      h_risks: "Risques et solutions envisagées", p_risks: "Ce qui peut mal se passer, et la parade prévue.", t_risk: "Risque", t_lvl: "Niveau", t_mit: "Solution envisagée",
      h_contact: "Passez à l'action", f_kind: "Je souhaite", f_name: "Nom", f_email: "E-mail", f_msg: "Message", f_send: "Envoyer", f_ok: "Message envoyé. Merci !", f_err: "Envoi impossible pour le moment.", f_net: "Serveur injoignable. Réessayez plus tard.", cta_map: "Ouvrir la carte",
      st: { done: "Fait", check: "À valider", next: "À venir", now: "En cours" }, lvl: { high: "Élevé", mid: "Moyen", low: "Faible" }, shot: "Feuille type : A4 portrait, 1:25 000, grille MGRS 1 km", pr: "À renseigner" },
    en: { nav_mooc: "Course", s_mooc: "Course", h_mooc: "A course, from map reading to survival", mooc_lead: "A free 14-module course: military and outdoor map reading (scales, relief, MGRS, compass, navigation), then wilderness survival (shelter, water, fire, alerting, first aid, hazards). Interactive exercises, graded quizzes, a final exam and a verifiable certificate. Course content is in French.", mooc_f1: "modules", mooc_f2: "lessons", mooc_f3: "questions", mooc_f4: "final exam questions", mooc_open: "Start the course →", mooc_exam: "Take the exam", nav_more: "More", lib_open: "Open the library →", nav_history: "History", nav_library: "Library", s_history: "History", s_library: "Library", h_history: "Five thousand years of military maps", h_library: "The PDF library", h_libr: "Principles", lib_cta: "Suggest a document", soon: "Soon", nav_context: "Context", nav_goals: "Goals", nav_solution: "Solution", nav_timeline: "Timeline", nav_budget: "Budget", nav_team: "Team", nav_risks: "Risks", nav_contact: "Contact", brandpage: "Brand guidelines",
      s_hero: "Summary", s_context: "Context", s_goals: "Goals", s_solution: "Solution", s_timeline: "Timeline", s_budget: "Budget", s_team: "Team", s_risks: "Risks", s_notes: "What's new", s_contact: "Contact",
      h_context: "The need, concretely", p_context: "Why a controlled paper map is still essential, and what field feedback has already changed.", h_facts: "Key figures", h_feedback: "Field feedback",
      h_goals: "Goals and scope", p_goals: "Measurable goals, and a clear line between what TACTX does and what it does not.", h_in: "In scope", h_out: "Out of scope",
      h_solution: "Solution and deliverables", p_solution: "How a map is produced, and what is already delivered or still to be validated.", h_deliv: "Deliverables", h_how: "How it works", h_features: "Features", h_scales: "Scales",
      h_timeline: "Timeline and milestones", p_timeline: "Completed and upcoming phases. Pending dates are to be set with the project owner.", delivery: "Delivery date:",
      h_budget: "Budget and funding", p_budget: "Costs, business model and funding needs.", t_item: "Item", t_amount: "Amount", t_note: "Detail", h_model: "Business model", h_need: "Funding plan",
      h_team: "Team and partners", p_team: "Who carries the project, and which open building blocks it relies on.", h_members: "Team", h_partners: "Partners and sources",
      h_risks: "Risks and planned responses", p_risks: "What could go wrong, and the planned countermeasure.", t_risk: "Risk", t_lvl: "Level", t_mit: "Planned response",
      h_contact: "Take action", f_kind: "I would like to", f_name: "Name", f_email: "Email", f_msg: "Message", f_send: "Send", f_ok: "Message sent. Thank you!", f_err: "Could not send right now.", f_net: "Server unreachable. Please try again later.", cta_map: "Open the map",
      st: { done: "Done", check: "To validate", next: "Upcoming", now: "In progress" }, lvl: { high: "High", mid: "Medium", low: "Low" }, shot: "Sample sheet: A4 portrait, 1:25,000, 1 km MGRS grid", pr: "To be filled in" }
  };
  /* accueil visuel : cartes d'outils, tuiles d'icônes, trois gestes (textes courts, FR et EN) */
  const V = {
    fr: { v_glance: "En un coup d'œil", v_more: "Voir toutes les nouveautés", v_less: "Réduire", v_how: "Trois gestes", dossier: "Dossier du projet", dossier_s: "Contexte · objectifs · calendrier · budget · équipe · risques",
      tools: [["Carte", "TACTX MAP", "Cartes PDF exactes, prêtes à imprimer", "1:5K → 1:250K", "map/", "Ouvrir"], ["Bibliothèque", "PDF", "Survie et méthodes, avec recherche", "OCR · carte mentale", "library/", "Explorer"], ["Formation", "TACTX Field", "De la lecture de carte à la survie", "14 modules · attestation", "mooc/", "Commencer"]],
      tiles: ["PDF à l'échelle exacte", "Grille MGRS", "Garmin · ATAK", "Hors ligne", "GPX · KML", "4 encres", "Bâtiments 3D", "FR · EN"],
      steps: [["Choisir", "Placez vos pages sur la carte"], ["Régler", "Échelle, papier, couches"], ["Exporter", "PDF, Garmin ou ATAK"]] },
    en: { v_glance: "At a glance", v_more: "Show all updates", v_less: "Collapse", v_how: "Three moves", dossier: "Project file", dossier_s: "Context · goals · timeline · budget · team · risks",
      tools: [["Map", "TACTX MAP", "Exact PDF maps, ready to print", "1:5K → 1:250K", "map/", "Open"], ["Library", "PDF", "Survival and methods, searchable", "OCR · mind map", "library/", "Explore"], ["Course", "TACTX Field", "From map reading to survival", "14 modules · certificate", "mooc/", "Start"]],
      tiles: ["Exact-scale PDF", "MGRS grid", "Garmin · ATAK", "Offline", "GPX · KML", "4 inks", "3D buildings", "FR · EN"],
      steps: [["Choose", "Place your pages on the map"], ["Set", "Scale, paper, layers"], ["Export", "PDF, Garmin or ATAK"]] }
  };
  const SVGNS = "http://www.w3.org/2000/svg";
  const svg = (box, parts, cls) => { const e = document.createElementNS(SVGNS, "svg"); e.setAttribute("viewBox", box); e.setAttribute("aria-hidden", "true"); if (cls) e.setAttribute("class", cls); for (const [d, c] of parts) { const p = document.createElementNS(SVGNS, "path"); p.setAttribute("d", d); if (c) p.setAttribute("class", c); e.append(p); } return e; };
  const ICO = ["M6 3h9l4 4v14H6z M15 3v4h4 M9 12h7 M9 16h7", "M3 3h18v18H3z M9 3v18 M15 3v18 M3 9h18 M3 15h18", "M8 2h8v20H8z M10 5h4v6h-4z M11 17h2", "M3 3l18 18 M7 17h10a4 4 0 0 0 1.5-7.7 M7 17a4 4 0 0 1-.6-7.9A6 6 0 0 1 12 6", "M5 20a2 2 0 1 0 .01 0 M19 4a2 2 0 1 0 .01 0 M7 19h6a3 3 0 0 0 0-6h-2a3 3 0 0 1 0-6h6", "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z", "M4 20V8l8-4 8 4v12z M4 8l8 4 8-4 M12 12v8", "M3 5h12 M9 3v2 M5 5c1 5 4 8 8 10 M13 5c-1 5-4 8-8 10 M14 21l4-10 4 10 M15.5 18h5"];
  const STEPICO = ["M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z M12 7.5a2.5 2.5 0 1 0 .01 0", "M4 7h10 M18 7h2 M4 17h2 M10 17h10 M14 5v4 M6 15v4", "M12 3v12 M7 10l5 5 5-5 M4 21h16"];
  /* illustrations des trois cartes : [tracé, classe] ; « a » = trait d'accent, « m » = trait discret */
  const ART = [
    [["M10 120c30-10 40-60 90-62s90 30 120 8 40-30 70-20", "m"], ["M30 150c40-20 50-70 100-74s80 28 110 8 50-26 80-16", "m"], ["M60 178c40-24 60-64 110-66s70 24 100 8 40-18 60-10", "m"], ["M120 96c10-14 36-14 46 0s-4 34-24 34-32-20-22-34z", "a"], ["M135 104c6-6 18-6 22 0s-2 14-12 14-14-8-10-14z", "a"], ["M0 40h320 M0 100h320 M0 160h320 M80 0v200 M160 0v200 M240 0v200", "g"], ["M232 70s-14-12-14-22a14 14 0 0 1 28 0c0 10-14 22-14 22z M232 42a6 6 0 1 0 .01 0", "p"]],
    [["M70 150V40h110l30 30v80z M180 40v30h30", "a"], ["M92 86h92 M92 106h92 M92 126h64", "m"], ["M96 164V56h-6a8 8 0 0 0-8 8v100h118", "m"], ["M236 70l24 8v72l-24-8z M262 78l14 6v72l-14-6", "g"]],
    [["M160 36a64 64 0 1 0 .01 0", "a"], ["M160 56a44 44 0 1 0 .01 0", "m"], ["M160 22v14 M160 164v14 M82 100h-14 M252 100h14", "m"], ["M160 100l14-34-14 14-14-14z M146 104l14 38 14-38", "g"], ["M160 66l12 34h-24z", "a"]]
  ];
  Object.assign(T.fr, U.fr, V.fr); Object.assign(T.en, U.en, V.en);
  T.fr.h_features = "Fonctions"; T.fr.h_scales = "Échelles"; T.en.h_features = "Features"; T.en.h_scales = "Scales";
  const { md } = window.TMW, SC = [5000, 10000, 15000, 24000, 25000, 48000, 50000, 100000, 200000, 250000], el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const detect = () => /^fr/i.test((navigator.languages && navigator.languages[0]) || navigator.language || "fr") ? "fr" : "en";
  let lang; try { lang = localStorage.getItem("tmw_lang"); } catch { /* stockage indisponible */ } lang = lang === "en" || lang === "fr" ? lang : detect();
  let notes = null, filter = "all", state = "loading", C = null, site = {};
  const tx = (x) => (x && typeof x === "object" && !Array.isArray(x) ? (x[lang] != null && x[lang] !== "" ? x[lang] : x.fr != null ? x.fr : x.en) || "" : x == null ? "" : String(x));
  const $ = (id) => document.getElementById(id), fill = (id, ...kids) => { const n = $(id); n.replaceChildren(...kids); return n; };
  const fmtDate = (d) => { const [y, m, j] = d.split("-").map(Number); return lang === "fr" ? `${j} ${T.fr.months[m - 1]} ${y}` : `${T.en.months[m - 1]} ${j}, ${y}`; };
  const stat = (v, l) => { const d = el("div"); d.append(el("b", "", tx(v)), el("span", "", tx(l))); return d; };
  const tagFill = (e, n, label) => { e.classList.add("rail"); e.replaceChildren(el("span", "no", n), el("span", "lab", label)); };

  function renderNotes() {
    const tl = $("tl"), f = $("filters"), L = T[lang]; tl.replaceChildren(); f.replaceChildren();
    if (state !== "ok") { tl.append(el("li", "empty", state === "err" ? L.err : L.loading)); return; }
    const cats = ["all", ...new Set(notes.map((n) => n.category))];
    if (cats.length > 2) for (const c of cats) { const b = el("button", "", c === "all" ? L.all : L.cat[c] || c); b.type = "button"; b.setAttribute("aria-pressed", String(c === filter)); b.onclick = () => { filter = c; renderNotes(); }; f.append(b); }
    const list = notes.filter((n) => filter === "all" || n.category === filter); if (!list.length) tl.append(el("li", "empty", L.empty));
    { const mb = $("tl-more"), upd = () => { mb.textContent = tl.classList.contains("all") ? L.v_less : L.v_more; }; mb.hidden = list.length <= 3; upd(); mb.onclick = () => { tl.classList.toggle("all"); upd(); }; }
    for (const n of list) { const li = el("li", "note"), meta = el("div", "meta"), title = (lang === "fr" ? n.title_fr || n.title_en : n.title_en || n.title_fr), body = lang === "fr" ? n.body_fr || n.body_en : n.body_en || n.body_fr;
      if (n.version) meta.append(el("span", "ver", n.version)); meta.append(el("span", "tag " + n.category, L.cat[n.category] || n.category), el("time", "", fmtDate(n.date))); if (n.pinned) meta.append(el("span", "pin", "★ " + L.pinned));
      li.append(meta, el("h3", "", title), md(body)); tl.append(li); }
  }
  /* sections pilotées par le contenu */
  function renderContent() {
    if (!C) return; const L = T[lang], h = C.hero || {}, c = C.context || {}, g = C.goals || {}, s = C.solution || {}, b = C.budget || {}, t = C.team || {}, k = C.cta || {};
    $("tagline").textContent = tx(h.tagline); $("lead").textContent = tx(h.summary); fill("figs", ...(h.figures || []).map((f) => stat(f.v, f.l)));
    $("ctx-problem").textContent = tx(c.problem);
    fill("ctx-points", ...(c.points || []).map((p, i) => { const d = el("div", "pt"); d.append(el("span", "n", String(i + 1).padStart(2, "0")), el("h3", "", tx(p.h)), el("p", "", tx(p.p))); return d; }));
    fill("ctx-facts", ...(c.facts || []).map((f) => stat(f.v, f.l)));
    fill("ctx-fb", ...(c.feedback || []).map((f) => { const d = el("div", "quote"), a = el("div"), r = el("div"); a.append(el("small", "", lang === "fr" ? "Retour" : "Feedback"), el("q", "", tx(f.q))); r.append(el("small", "", lang === "fr" ? "Réponse" : "Response"), el("p", "", tx(f.a))); d.append(a, r); return d; }));
    fill("goal-t", ...(g.targets || []).map((f) => stat(f.v, f.l)));
    fill("goal-in", ...(g.in || []).map((x) => el("li", "", tx(x)))); fill("goal-out", ...(g.out || []).map((x) => el("li", "", tx(x))));
    fill("sol-steps", ...(s.steps || []).map((x) => { const li = el("li"); li.append(el("h3", "", tx(x.h)), el("p", "", tx(x.p))); return li; }));
    fill("sol-deliv", ...(s.deliverables || []).map((x) => { const d = el("div"); d.append(el("span", "st " + x.s, L.st[x.s] || x.s), el("span", "", tx(x.t))); return d; }));
    const tlv = C.timeline || []; fill("gantt", ...tlv.map((x) => { const d = el("div", "ph " + x.s); d.append(el("time", "", tx(x.date)), el("h3", "", tx(x.t)), el("p", "", tx(x.d))); return d; }));
    const last = tlv[tlv.length - 1]; $("deliv-date").textContent = last ? `${L.delivery} ${tx(last.date)}` : ""; $("deliv-date").hidden = !last;
    $("bud-intro").textContent = tx(b.intro); fill("bud-rows", ...(b.lines || []).map((x) => { const tr = el("tr"); tr.append(el("td", "", tx(x.l)), el("td", "num", tx(x.a)), el("td", "", tx(x.n))); return tr; }));
    $("bud-model").textContent = tx(b.model); $("bud-need").textContent = tx(b.need);
    fill("team-m", ...(t.members || []).map((m) => { const d = el("div", "person"); d.append(el("h3", "", tx(m.name)), el("div", "role", tx(m.role)), el("p", "", tx(m.skills))); return d; }));
    fill("team-p", ...(t.partners || []).map((p) => { const d = el("div", "chip"); d.append(el("b", "", tx(p.name)), el("span", "", tx(p.d))); return d; })); $("team-note").textContent = tx(t.note);
    fill("risk-rows", ...(C.risks || []).map((r) => { const tr = el("tr"), td = el("td"); td.append(el("span", "lvl " + r.lvl, L.lvl[r.lvl] || r.lvl)); tr.append(el("td", "", tx(r.r)), td, el("td", "", tx(r.m))); return tr; }));
    const hs = C.history || {}; $("hist-intro").textContent = tx(hs.intro); $("hist-note").textContent = tx(hs.note);
    fill("hist", ...(hs.items || []).map((it) => { const li = el("li", "hi"), body = el("div"); li.append(el("div", "yr", tx(it.year))); body.append(el("h3", "", tx(it.t)), el("p", "", tx(it.p))); li.append(body);
      const im = it.img, ok = im && /^(assets\/[\w.-]+|https:\/\/upload\.wikimedia\.org\/[^\s"'<>]+)$/.test(im.src || "");
      if (ok) { const fg = el("figure"), pic = el("img"); pic.src = im.src; pic.alt = tx(im.alt); pic.loading = "lazy"; pic.decoding = "async"; pic.referrerPolicy = "no-referrer"; pic.addEventListener("error", () => { fg.remove(); li.classList.add("noimg"); }); fg.append(pic);
        const cap = el("figcaption", "", im.credit || ""); if (/^https:\/\/commons\.wikimedia\.org\//.test(im.page || "")) { const a = el("a", "", " · " + (lang === "fr" ? "fichier source" : "source file")); a.href = im.page; a.target = "_blank"; a.rel = "noopener noreferrer"; cap.append(a); } fg.append(cap); li.append(fg); } else li.classList.add("noimg");
      return li; }));
    const lb = C.library || {}; $("lib-intro").textContent = tx(lb.intro); $("lib-status").textContent = tx(lb.status);
    fill("lib-cats", ...(lb.cats || []).map((x) => { const n = ((C.catalog && C.catalog.docs) || []).filter((y) => x.theme && y.theme === x.theme).length, d = el("div", "pt"), h = el("h3", "", tx(x.h)); h.append(el("small", "", n ? n + " " + (lang === "fr" ? (n > 1 ? "documents" : "document") : (n > 1 ? "documents" : "document")) : L.soon)); d.append(h, el("p", "", tx(x.p))); return d; })); fill("lib-rules", ...(lb.rules || []).map((x) => el("li", "", tx(x))));
    $("cta-title").textContent = tx(k.title); $("cta-text").textContent = tx(k.text); $("cta-note").textContent = tx(k.note);
    const sel = $("f-kind"), cur = sel.value; sel.replaceChildren(...(k.options || []).map((o) => { const op = el("option", "", tx(o.l)); op.value = o.k; return op; })); if (cur) sel.value = cur;
    const em = $("cta-mail"); const addr = String(k.email || "").trim(); em.hidden = !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(addr); if (!em.hidden) { em.textContent = addr; em.href = "mailto:" + addr; }
  }
  function renderStatic() {
    const L = T[lang]; document.documentElement.lang = lang; document.querySelectorAll("[data-i]").forEach((e) => { if (L[e.dataset.i] != null) e.textContent = L[e.dataset.i]; });
    document.querySelectorAll("[data-tag]").forEach((e) => tagFill(e, e.dataset.tag, L["s_" + e.dataset.s])); /* étiquettes MGRS : numéro + mot-clé */
    const tc = $("tcards"); tc.replaceChildren(); L.tools.forEach(([h, sub, cap, chip, href, go], i) => { const a = el("a", "tcard"); a.href = href; const art = el("div", "art"); art.append(svg("0 0 320 200", ART[i].map(([d, c]) => [d, "s-" + c]))); const b = el("div", "tb"); b.append(el("span", "tsub", sub), el("h3", "", h), el("p", "", cap), el("span", "chip", chip), el("span", "go", go + " →")); a.append(art, b); tc.append(a); });
    const tl = $("tiles"); tl.replaceChildren(); L.tiles.forEach((t, i) => { const d = el("div", "tile"); d.append(svg("0 0 24 24", ICO[i].split(/(?= M)/).map((x) => [x.trim()])), el("span", "", t)); tl.append(d); });
    const vs = $("vsteps"); vs.replaceChildren(); L.steps.forEach(([h, p], i) => { const li = el("li"); const n = el("span", "no", String(i + 1)); li.append(svg("0 0 24 24", STEPICO[i].split(/(?= M)/).map((x) => [x.trim()])), n, el("b", "", h), el("span", "", p)); vs.append(li); });
    const g = $("fgrid"); g.replaceChildren(); L.feat.forEach(([h, p], i) => { const c = el("div", "pt"); c.append(el("span", "n", String(i + 1).padStart(2, "0")), el("h3", "", h), el("p", "", p)); g.append(c); });
    const tb = $("stab"); tb.replaceChildren(); for (const sc of SC) { const w = +(194 * sc / 1e6).toFixed(1), h = +(257 * sc / 1e6).toFixed(1), G = sc <= 10000 ? 100 : sc >= 200000 ? 10000 : 1000, tr = el("tr");
      tr.append(el("td", "", "1:" + sc.toLocaleString(lang === "fr" ? "fr-FR" : "en-US").replace(/[  ]/g, " ")), el("td", "", L.use[sc]), el("td", "", `${w} × ${h} km`), el("td", "", L.grid[G])); tb.append(tr); }
    $("lang").value = lang; document.title = "TACTX MW — Military Work"; $("shot").textContent = L.shot; renderContent(); renderNotes(); banner(); if (window.tmwTheme) window.tmwTheme.sync();
  }
  const banner = () => { const b = $("banner"), t = lang === "fr" ? site.banner_fr || site.banner_en : site.banner_en || site.banner_fr; b.hidden = !t; b.textContent = t || ""; };
  $("lang").onchange = (e) => { lang = e.target.value; try { localStorage.setItem("tmw_lang", lang); } catch { /* stockage indisponible */ } renderStatic(); };
  /* formulaire de contact */
  $("cf").onsubmit = async (e) => { e.preventDefault(); const f = $("cf").elements, m = $("f-msg"), L = T[lang], btn = f.send; m.textContent = ""; m.className = "msg"; btn.disabled = true;
    try { const r = await fetch("api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: f.kind.value, name: f.name.value, email: f.email.value, message: f.message.value, lang, website: f.website.value }) }); const j = await r.json().catch(() => ({}));
      if (r.ok) { m.textContent = L.f_ok; m.className = "msg ok"; $("cf").reset(); } else { m.textContent = j.error || L.f_err; m.className = "msg err"; } } catch { m.textContent = L.f_net; m.className = "msg err"; } btn.disabled = false; };
  $("lib-cta").addEventListener("click", () => { $("f-kind").value = "library"; });
  /* le dossier du projet est replié : on l'ouvre quand un lien ou l'adresse vise une de ses sections */
  const dos = document.getElementById("dossier");
  const openFor = (h) => { if (!dos || !h || h.length < 2) return; let t = null; try { t = document.getElementById(decodeURIComponent(h.slice(1))); } catch { /* ignoré */ } if (t && dos.contains(t)) { dos.open = true; setTimeout(() => t.scrollIntoView(), 0); } };
  document.addEventListener("click", (e) => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (a) openFor(a.getAttribute("href")); });
  window.addEventListener("hashchange", () => openFor(location.hash)); openFor(location.hash);
  renderStatic();
  fetch("api/content").then((r) => (r.ok ? r.json() : Promise.reject())).catch(() => fetch("content.default.json").then((r) => r.json())).then((d) => { C = d; renderContent(); }).catch(() => {});
  fetch("api/notes").then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => { notes = d; state = "ok"; renderNotes(); }).catch(() => { state = "err"; renderNotes(); });
  fetch("api/site").then((r) => (r.ok ? r.json() : {})).then((s) => { site = s; banner(); const c = document.querySelector(".coord"); if (c && s.version) c.textContent = "TACTX MAP " + s.version; }).catch(() => {});
})();
