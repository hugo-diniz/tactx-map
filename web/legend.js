/* PDF « Légende & guides » (US Letter portrait) : légende (image des symboles du style + textes), romers, lecture de grille, G–M, impression. Sans DOM. */
(function (root) {
  const M = 12;

  /* traduction française des libellés de la légende (clé = texte anglais d'origine, ligne par ligne) */
  const LEG_FR = { "TERRAIN": "RELIEF", "TRANSPORT (CONT.)": "TRANSPORT (SUITE)", "Shading: hillshade, lit from the north-west.": "Ombrage : relief éclairé depuis le nord-ouest.", "STRUCTURES (CONT.)": "STRUCTURES (SUITE)",
    "Secondary road": "Route secondaire", "Contours: index (every 5th, numbered) and": "Courbes : maîtresses (une sur cinq, numérotées) et", "intermediate. Interval per sheet, in the collar.": "intermédiaires. Équidistance par feuille, dans le cartouche.",
    "Hedge": "Haie", "1:15k sheets only": "feuilles 1:15k seulement", "Tertiary road": "Route tertiaire", "City": "Ville", "Service road, driveway": "Voie de service, allée", "Town": "Bourg", "Saddle, pass": "Col, selle",
    "Unpaved road (white dashes)": "Route non revêtue (tirets blancs)", "Village, suburb": "Village, banlieue", "Terrain name: ridge, gap, valley (GNIS)": "Nom de relief : crête, brèche, vallée (GNIS)", "Bridge": "Pont", "Hamlet, neighbourhood": "Hameau, quartier",
    "Bay, channel, rapids (GNIS)": "Baie, chenal, rapides (GNIS)", "Tunnel": "Tunnel", "Locality, isolated dwelling": "Lieu-dit, habitation isolée", "COVER": "OCCUPATION DU SOL", "Ferry route": "Liaison par bac", "Church": "Église", "Synagogue": "Synagogue",
    "Mosque": "Mosquée", "Other worship": "Autre lieu de culte", "Fire station": "Caserne de pompiers", "Police": "Police", "Hospital": "Hôpital", "Clinic, doctor": "Clinique, médecin", "School": "École", "College": "Collège, université",
    "Post office": "Bureau de poste", "Courthouse, town hall": "Tribunal, mairie", "Prison": "Prison", "Campground": "Camping", "Cabin, shelter, hut": "Cabane, abri, refuge", "Monument, ruins": "Monument, ruines", "Runway, with length (m)": "Piste, avec longueur (m)",
    "Marina, harbour": "Port de plaisance, port", "Drinking water": "Eau potable", "Taxiway": "Voie de circulation", "Viewpoint": "Point de vue", "Fuel": "Carburant", "Guidepost": "Poteau indicateur", "Picnic site": "Aire de pique-nique", "Water tower": "Château d'eau",
    "Spring": "Source", "Waterfall": "Cascade", "Trailhead": "Départ de sentier", "Cave entrance": "Entrée de grotte", "Mine, adit": "Mine, galerie", "Woods: deciduous or mixed": "Bois : feuillus ou mixtes", "Road name": "Nom de route",
    "Woods: evergreen": "Bois : résineux", "Track: 4WD, forest road": "Piste : 4x4, route forestière", "Wooded swamp; tidal flat, mangrove": "Marais boisé ; estran, mangrove", "Wetland, marsh": "Zone humide, marais", "Path, trail": "Chemin, sentier",
    "Sand, beach": "Sable, plage", "Bare rock, scree": "Roche nue, éboulis", "Track, path: no public access": "Piste, chemin : accès non public", "Glacier, snow": "Glacier, neige", "Trail name": "Nom de sentier",
    "Flood zone edge: 1% annual chance (FEMA)": "Limite de zone inondable : 1 % par an (FEMA)", "Gate, barrier": "Portail, barrière", "Regulatory floodway (FEMA)": "Zone d'écoulement réglementaire (FEMA)",
    "Railway; yard and siding tracks; rail yard (named": "Voie ferrée ; voies de service et de garage ; gare de triage (nommée", "on 1:25k and": "sur 1:25k et", "1:15k sheets)": "feuilles 1:15k)", "City: industrial": "Ville : industriel", "City: commercial": "Ville : commercial",
    "City: institutional": "Ville : institutionnel", "City: park": "Ville : parc", "City: woods": "Ville : bois", "Airport": "Aéroport", "Helipad": "Héliport", "Military area": "Zone militaire", "Interstate, US route, other": "Autoroute, route nationale, autre", "route": "route",
    "National Guard": "Garde nationale", "Motorway exit number": "Numéro de sortie d'autoroute", "STRUCTURES": "STRUCTURES", "Cemetery": "Cimetière", "Other landmark": "Autre repère", "Buildings, true size and shape; built-up tint": "Bâtiments, taille et forme réelles ; teinte de zone bâtie",
    "over dense town cores (1:50k)": "sur les centres denses (1:50k)", "Large building, grey inside: from 5,000 m² (1:50k": "Grand bâtiment, gris à l'intérieur : dès 5 000 m² (1:50k", "20,000 m²;": "20 000 m² ;", "1:15k 2,000 m²)": "1:15k 2 000 m²)",
    "Quarry, landfill": "Carrière, décharge", "Dam": "Barrage", "WATER": "EAU", "Triangulation station, height (m)": "Point géodésique, altitude (m)", "Benchmark, height (m)": "Repère de nivellement, altitude (m)", "not on 1:50k sheets": "absent des feuilles 1:50k",
    "Tower, mast: height above ground (m)": "Tour, mât : hauteur au-dessus du sol (m)", "Survey landmark (NGS):": "Repère géodésique (NGS) :", "its object’s icon": "icône de son objet", "Lake, river, perennial stream: blue tint in the": "Lac, rivière, cours d'eau permanent : teinte bleue dans",
    "shading": "l'ombrage", "River flow arrow": "Flèche d'écoulement de rivière", "River name": "Nom de rivière", "Stack, cooling tower": "Cheminée, tour de refroidissement", "Tank, refinery": "Réservoir, raffinerie", "Lake name": "Nom de lac",
    "Silo, grain elevator": "Silo, élévateur à grains", "Wind turbine": "Éolienne", "Crane (temporary)": "Grue (temporaire)", "Dam (obstacle)": "Barrage (obstacle)", "Oil rig, platform": "Plateforme pétrolière", "Solar farm": "Centrale solaire",
    "Sea: teal in the shading, darker with depth": "Mer : turquoise dans l'ombrage, plus foncée avec la profondeur", "Depth contour, depth (m)": "Isobathe, profondeur (m)", "Buoy": "Bouée", "Beacon": "Balise", "Wreck": "Épave",
    "National boundary, country": "Frontière nationale, pays", "names": "noms", "State, province boundary, names": "Limite d'État, de province, noms", "Power line, under 115 kV": "Ligne électrique, moins de 115 kV", "Substation": "Poste électrique",
    "MGRS 1 km grid line, 100 m ticks": "Ligne de grille MGRS de 1 km, repères de 100 m", "City, town limit": "Limite de ville, de commune", "GRID": "GRILLE", "Wall": "Mur", "Power plant": "Centrale électrique", "Fence": "Clôture",
    "Trunk road, primary road": "Route nationale, route principale", "County boundary, names": "Limite de comté, noms", "Pipeline (faded: underground)": "Pipeline (estompé : enterré)", "Motorway, freeway": "Autoroute, voie rapide",
    "Park, protected land name": "Nom de parc, de terre protégée", "Pylon; height shown from 60 m (1:50k 100 m)": "Pylône ; hauteur indiquée dès 60 m (1:50k 100 m)", "TRANSPORT": "TRANSPORT", "Easement; protected land, access limited or": "Servitude ; terre protégée, accès limité ou",
    "unknown": "inconnu", "Power line, 115 kV and over": "Ligne électrique, 115 kV et plus", "Sounding, depth (m)": "Sondage, profondeur (m)", "Protected land closed to the public": "Terre protégée fermée au public", "Utility pole": "Poteau",
    "Other obstacle (FAA)": "Autre obstacle (FAA)", "Rock, obstruction": "Roche, obstruction", "Park, public land: band inside the boundary": "Parc, terre publique : bande à l'intérieur de la limite", "Radio repeater: callsign,": "Relais radio : indicatif,", "MHz": "MHz",
    "Height above ground (m), FAA obstacles; 1:50k": "Hauteur au-dessus du sol (m), obstacles FAA ; 1:50k", "sheets from 60 m": "feuilles dès 60 m", "Intermittent stream, ditch, drain, with flow": "Cours d'eau intermittent, fossé, drain, avec flèche",
    "arrow": "d'écoulement", "Light": "Feu", "House number": "Numéro de maison", "Cell tower: carrier, height above ground (m)": "Antenne relais : opérateur, hauteur au-dessus du sol (m)", "Stream flow arrow": "Flèche d'écoulement de ruisseau", "PLACES": "LIEUX",
    "Minor, residential road": "Route secondaire locale, résidentielle", "Peak, with name and height (m); hilltop": "Sommet, avec nom et altitude (m) ; sommet de colline", "height, main summit bold; road junction": "altitude, sommet principal en gras ; croisement de routes", "height": "altitude",
    "Guard rail, berm": "Glissière, talus" };
  const LEG_FR_PARA = { "READING A GRID REFERENCE": ["LIRE UNE RÉFÉRENCE DE GRILLE", "Lisez d'abord vers la droite, puis vers le haut. Le coin SW de la feuille donne la zone de grille et le carré de 100 km (16S DE) ; les chiffres sur les bords nomment les lignes de 1 km. Est : la ligne à l'ouest du point ; nord : la ligne au sud du point. Posez le coin d'un romer sur le point, bords le long de la grille, et lisez où ces deux lignes croisent ses échelles. Lignes 32 et 66, romer 740 m et 410 m : 16S DE 327 664 à 100 m, 16S DE 3274 6641 à 10 m. Utilisez le romer de l'échelle de la feuille."],
    "GRID–MAGNETIC ANGLE": ["ANGLE GRILLE – MAGNÉTIQUE", "Le cartouche de chaque feuille donne l'angle G–M : du nord de la grille (les lignes de grille) au nord magnétique (l'aiguille de la boussole), en degrés est ou ouest, avec sa variation annuelle. Carte vers boussole (azimut de grille vers azimut magnétique) : soustrayez un angle est, ajoutez un angle ouest. Boussole vers carte : ajoutez un angle est, soustrayez un angle ouest."],
    "ROMERS": ["ROMERS", "Découpez le long des pointillés. Les bords haut et droit sont les échelles et le coin se pose sur le point. Un rapporteur-romer fait le même travail, en plus durable."] };
  const K = 25.4 / 72;                                              // pt -> mm
  const fit = (pdf, t, wmm, max) => { pdf.setFontSize(10); const w = pdf.getTextWidth(t); return Math.max(2.5, Math.min(max, w ? 10 * wmm / w : max)); };
  function romer(pdf, X, Y, scale, label) {                         // (X,Y) : coin haut-gauche du cadre pointillé (mm) ; échelles en haut et à droite
    const S = 1e6 / scale, m = 1.6, tick = scale >= 48000 ? 20 : 10, k = S / 1000, x = X + m, y = Y + m, small = scale >= 48000;
    pdf.setDrawColor(0); pdf.setTextColor(0); pdf.setLineWidth(0.2); pdf.setLineDashPattern([1.2, 1.2], 0); pdf.rect(X, Y, S + 2 * m, S + 2 * m); pdf.setLineDashPattern([], 0);
    pdf.setLineWidth(0.2); pdf.line(x, y, x + S, y); pdf.line(x + S, y, x + S, y + S); pdf.setLineWidth(0.12); pdf.setFont("helvetica", "normal"); pdf.setFontSize(small ? 3.6 : 4.4);
    for (let d = tick; d < 1000; d += tick) { const big = d % 100 === 0, mid = d % 50 === 0, l = big ? 3.4 : mid ? 2.2 : 1.2, xx = x + S - d * k, yy = y + d * k;
      pdf.line(xx, y, xx, y + l); pdf.line(x + S, yy, x + S - l, yy);
      if (big) { pdf.text(String(d / 100), xx, y + l + 1.9, { align: "center" }); pdf.text(String(d / 100), x + S - l - 0.6, yy + 0.8, { align: "right" }); } }
    pdf.setFont("helvetica", "bold"); pdf.setFontSize(small ? 8.2 : 10.5); pdf.text(label, x + S / 2, y + S / 2, { align: "center" });
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(small ? 3.6 : 4.4); pdf.text(`100 m · ${tick} m ticks`, x + S / 2, y + S / 2 + 3.6, { align: "center" });
    return S + 2 * m;
  }
  const logo = (pdf) => { const h = 16, w = h * (root.LOGO_RATIO || 0.7445); if (root.LOGO_PRINT) pdf.addImage(root.LOGO_PRINT, "PNG", 215.9 - M - w, 10, w, h); };
  const H = (pdf, t, x, y) => { pdf.setFont("helvetica", "bold"); pdf.setFontSize(8); pdf.setTextColor(0); pdf.text(t.toUpperCase(), x, y); pdf.setLineWidth(0.3); pdf.line(x, y + 1.2, x + 88, y + 1.2); };
  const P = (pdf, t, x, y, w, s = 6.5) => { pdf.setFont("helvetica", "normal"); pdf.setFontSize(s); const l = pdf.splitTextToSize(t, w); pdf.text(l, x, y); return y + l.length * s * 0.42; };

  function legend(pdf, o = {}) {
    const fr = o.lang === "fr", L = (t) => (fr && LEG_FR[t]) || t, D = root.LEGEND_DATA || {}, T = (t, xp, yp, wp, hp, bold, grey) => { pdf.setFont("helvetica", bold ? "bold" : "normal"); pdf.setTextColor(grey ? 120 : 0);
      pdf.setFontSize(fit(pdf, t, wp * K, hp * 0.92)); pdf.text(t, xp * K, (yp + hp * 0.8) * K); };
    pdf.setTextColor(0);
    if (root.LOGO_PRINT) { const h = 34 * K, w = h * (root.LOGO_RATIO || 0.7445); pdf.addImage(root.LOGO_PRINT, "PNG", 506 * K, 15 * K, w, h); }
    ["TACTX", "MAP"].forEach((t, i) => T(t, 538.2, 17.6 + i * 8.6, 30, 8.9, true));
    T(fr ? "LÉGENDE" : "LEGEND", 22.5, 17.4, 65.4, 25.7, true); T(fr ? "MÉTRIQUE · HAUTEURS EN MÈTRES" : "METRIC · HEIGHTS IN METRES", 23.1, 43.3, 78.5, 8.2, true);
    T(fr ? "Chaque symbole des feuilles TACTX MAP, dessiné à la taille 1:25 000 et 1:24 000 d'après le même style que les cartes." : "Every symbol on TACTX MAP sheets, drawn at 1:25,000 and 1:24,000 size from the same style as the maps.", 152.9, 19.4, 309.7, 5.9);
    T(fr ? "Les feuilles 1:50 000 et 1:48 000 dessinent lignes et symboles 15 % plus petits, texte inchangé ; les feuilles 1:15 000 utilisent ces tailles." : "1:50,000 and 1:48,000 sheets draw lines and symbols 15% smaller, text unchanged; 1:15,000 sheets use these sizes.", 152.9, 26.8, 320, 5.9);
    T(fr ? "Hauteurs, profondeurs et courbes en mètres ; la grille MGRS et les romers sont métriques sur chaque feuille." : "Heights, depths and contours in metres; the MGRS grid and the romers are metric on every sheet.", 152.9, 34.2, 266.1, 5.9);
    if (D.img) pdf.addImage(D.img, "PNG", 22.535 * K, 69.449 * K, 2363 * 0.239949 * K, 2246 * 0.239947 * K, undefined, "FAST");
    const rows = D.txt || [], room = (x, y, w) => { if (!fr) return w; const nb = rows.filter((r) => Math.abs(r[1] - y) < 2 && r[0] > x + 8 && r[0] - x < 130).map((r) => r[0]); const colEnd = x < 215 ? 208 : x < 409 ? 405 : 589.5;
      return Math.max(w, (nb.length ? Math.min(...nb) - 4 : colEnd) - x); };
    rows.forEach(([x, y, w, h, t]) => { if (fr && x > 366 && x < 367.5 && y >= 612) return; T(L(t), x, y, room(x, y, w), h, h >= 8, /sheets only$|^not on /.test(t)); });
    if (fr) for (const [k, [title, body]] of Object.entries(LEG_FR_PARA)) { const yy = (D.txt || []).find((r) => r[4] === k)[1];
      T(title, 366.9, yy, 80, 8.7, true); pdf.setFont("helvetica", "normal"); pdf.setFontSize(5); pdf.setTextColor(0);
      pdf.text(pdf.splitTextToSize(body, 221 * K).slice(0, 7), 366.9 * K, (yy + 8.7 + 6.4) * K, { lineHeightFactor: 1.32 }); }
    [[25000, "1:25,000", 7.87, 216.9], [24000, "1:24,000", 53.85, 216.9], [50000, "1:50,000", 101.6, 216.9], [48000, "1:48,000", 101.6, 242.3]].forEach(([sc, lab, X, Y]) => romer(pdf, X, Y, sc, lab));
    pdf.setDrawColor(0); pdf.setLineWidth(0.3); pdf.line(7.87, 268.4, 107.87, 268.4); pdf.line(7.87, 266.6, 7.87, 270.2); pdf.line(107.87, 266.6, 107.87, 270.2);
    const bar = fr ? "100 mm — imprimez en taille réelle / 100 %. Si cette barre ne mesure pas 100 mm, les romers sont faux." : "100 mm — print at Actual size / 100 %. If this bar is not 100 mm, the romers are wrong.";
    pdf.setFont("helvetica", "normal"); pdf.setTextColor(0); pdf.setFontSize(fit(pdf, bar, 68.4, 5.2)); pdf.text(bar, 57.87, 271.9, { align: "center" });
    pdf.setTextColor(150); pdf.setFontSize(3.8); pdf.text(fr ? `Légende TACTX MAP, métrique · générée le ${o.date || ""} à partir du style d'impression · ${o.host || ""}` : `TACTX MAP legend, metric · generated ${o.date || ""} from the print style · ${o.host || ""}`, 7.95, 276.2); pdf.setTextColor(0);
  }

  /* guide d'impression : contenu EN / FR */
  const PRINT = {
    en: { title: "PRINTING", sub: "PRINT, CHECK, JOIN AND CARRY YOUR MAP PAGES",
      left: [["Print at actual size", "Every page is a true-scale map: its grid, scale bars and romers are only right if the paper shows it at 100 %.\nAcrobat/Reader: Actual size · Chrome/Edge: More settings › Scale › Custom: 100 · Firefox: Scale 100 % · Preview (Mac): Scale 100 %, not “Fit”.\nThen measure the km bar in the collar: 100 mm. 3 to 4 % too short: the paper was shrunk, print again."],
        ["Printer settings", "US Letter paper. Colour on (red and black roads, blue water, brown contours and green woods only read in colour). Highest quality (draft mode thins the contours first). Borderless printing: off (it enlarges the page)."],
        ["Paper and ink", "Laser toner does not run in the rain; most inkjet inks do (prefer pigment ink). In the field: waterproof paper suited to your printer, or synthetic sheets for laser. 90 gsm rather than 75 gsm for folding."],
        ["Legend on the back", "1. Print the maps. 2. Put them back in the tray to print the reverse (the orientation depends on the printer: try one marked sheet first). 3. Print the legend, one per map. Its romers also need 100 %."],
        ["Fold and carry", "Fold the work area face out, with the creases off your route. Plastic sleeve or map case. Soft pencil on paper; erasable marker on laminated sheets. Carry a spare."]],
      right: [["If the bar is wrong", "Shorter (94 to 97 mm): the page was fitted to the printable area -> print at 100 %. Longer: borderless or “fill the page” mode -> turn it off. Vertically: measure a grid square both ways; a few tenths of a mm are normal."],
        ["One page covers (portrait; landscape swaps)", "1:15,000 -> 3 × 3.6 km, 66.7 mm square\n1:24,000 -> 4.8 × 5.76 km, 41.7 mm square\n1:25,000 -> 5 × 6 km, 40.0 mm square\n1:48,000 -> 9.6 × 11.52 km, 20.8 mm square\n1:50,000 -> 10 × 12 km, 20.0 mm square"],
        ["Joining pages", "Pages picked together meet exactly on their frames: no overlap, no gap, the grid carries on. 1. Fold the margin under the frame line (or cut it): right margin if the neighbour is east; bottom margin (with the collar) if south; in landscape, the collar is the right margin. 2. Lay the fold on the neighbour's frame, align two grid lines, tape on the back. The PDF runs north -> south, west -> east; the SW-corner reference in each collar tells where the page goes. The collar QR reopens the page set in the tool (if it can be reached at that address)."],
        ["Before you leave", "[ ] The km bar measures what the collar says.\n[ ] All pages, in order, joined or numbered.\n[ ] A recent print: the G–M angle is for the print date and magnetic north moves every year.\n[ ] The legend, on the back or in the sleeve.\n[ ] A spare and a pencil."]],
      bar: "100 mm. Measure it: if not, your printer is scaling the pages. Print at actual size / 100 %.", foot: "TACTX MAP printing guide" },
    fr: { title: "IMPRESSION", sub: "IMPRIMER, VÉRIFIER, RACCORDER ET EMPORTER VOS PAGES",
      left: [["Imprimer à taille réelle", "Chaque page est une carte à l'échelle : grille, barres et romers ne sont justes que si le papier est à 100 %.\nAcrobat/Reader : Taille réelle · Chrome/Edge : Plus de paramètres › Échelle › Personnalisée : 100 · Firefox : Échelle 100 % · Aperçu (Mac) : Échelle 100 %, pas « Ajuster ».\nMesurez ensuite la barre km du cartouche : 100 mm. 3 à 4 % trop court : le papier a été réduit, réimprimez."],
        ["Réglages de l'imprimante", "Papier US Letter. Couleur activée (routes rouges et noires, eau bleue, courbes brunes, bois verts ne se distinguent qu'en couleur). Qualité maximale (le mode brouillon amincit d'abord les courbes). Impression sans bordure : désactivée (elle agrandit la page)."],
        ["Papier et encre", "Le toner laser ne coule pas sous la pluie ; la plupart des encres jet d'encre, si (préférez l'encre pigmentée). Sur le terrain : papier étanche adapté à votre imprimante, ou feuilles synthétiques en laser compatible. Papier 90 g/m² plutôt que 75 g/m² pour plier."],
        ["La légende au dos", "1. Imprimez les cartes. 2. Remettez-les dans le bac pour imprimer le verso (le sens dépend de l'imprimante : essayez d'abord une feuille repérée). 3. Imprimez la légende, une par carte. Ses romers exigent aussi 100 %."],
        ["Plier et emporter", "Pliez la zone de travail face visible, créez les plis hors de votre itinéraire. Pochette plastique ou porte-carte. Crayon tendre sur papier ; feutre effaçable sur support plastifié. Emportez un double."]],
      right: [["Si la barre est fausse", "Plus courte (94 à 97 mm) : page ajustée à la zone imprimable -> imprimer à 100 %. Plus longue : mode sans bordure ou « remplir la page » -> désactiver. Verticalement : mesurez un carré de grille dans les deux sens ; quelques dixièmes de mm sont normaux."],
        ["Une page couvre (portrait ; le paysage échange)", "1:15,000 -> 3 × 3,6 km, carré de 66,7 mm\n1:24,000 -> 4,8 × 5,76 km, carré de 41,7 mm\n1:25,000 -> 5 × 6 km, carré de 40,0 mm\n1:48,000 -> 9,6 × 11,52 km, carré de 20,8 mm\n1:50,000 -> 10 × 12 km, carré de 20,0 mm"],
        ["Raccorder des pages", "Les pages posées ensemble se rejoignent exactement sur leurs cadres : ni recouvrement ni écart, la grille continue. 1. Repliez la marge sous le trait du cadre (ou coupez-la) : marge droite si voisin à l'est ; marge du bas (avec le cartouche) si voisin au sud ; en paysage, le cartouche est la marge droite. 2. Posez le pli sur le cadre du voisin, alignez deux lignes de grille, scotchez au dos. Le PDF suit l'ordre nord -> sud, ouest -> est ; la référence du coin SW de chaque cartouche indique la place de la page. Le QR du cartouche rouvre le jeu de pages dans l'outil (si l'outil est joignable à cette adresse)."],
        ["Avant de partir", "[ ] La barre km mesure ce que dit le cartouche.\n[ ] Toutes les pages, dans l'ordre, raccordées ou numérotées.\n[ ] Impression récente : l'angle G–M vaut pour la date d'impression et le nord magnétique bouge chaque année.\n[ ] La légende, au dos ou dans la pochette.\n[ ] Un double et un crayon."]],
      bar: "100 mm. Mesurez-la : sinon votre imprimante met les pages à l'échelle. Imprimez en taille réelle / 100 %.", foot: "Guide d'impression TACTX MAP" } };
  function printing(pdf, o = {}) {
    const C = PRINT[o.lang === "fr" ? "fr" : "en"];
    logo(pdf);
    pdf.setTextColor(0); pdf.setFont("helvetica", "bold"); pdf.setFontSize(26); pdf.text(C.title, M, 22);
    pdf.setFontSize(6); pdf.text(C.sub, M, 27);
    const col = (x, secs) => { let y = 40; secs.forEach(([h, t]) => { H(pdf, h, x, y); y = P(pdf, t, x, y + 6, 88) + 5; }); };
    col(M, C.left); col(M + 100, C.right);
    pdf.setDrawColor(0); pdf.setLineWidth(0.4); pdf.line(M, 262, M + 100, 262); pdf.line(M, 260, M, 264); pdf.line(M + 100, 260, M + 100, 264);
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(6.5); pdf.text(C.bar, M, 268);
    pdf.setFontSize(5); pdf.setTextColor(110); pdf.text(`${C.foot} · ${o.date || ""} · ${o.host || ""}`, M, 275);
  }

  /* ---- guide « Terrain » : schémas de courbes de niveau calculés (marching squares), 2D ---- */
  const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const SURF = {
    hill: (x, y) => 100 * Math.exp(-(x * x * 2.2 + y * y * 3.2)) + 12 * (1 - x) * 0.5,
    saddle: (x, y) => 55 + 48 * (x * x) - 55 * (y * y) + 12 * x * y,
    ridge: (x, y) => 100 * Math.exp(-y * y * 5) * (1.05 - 0.45 * (x + 1) / 2) + 8 * (1 - (x + 1) / 2),
    valley: (x, y) => 110 - 90 * Math.exp(-y * y * 5) * (1.05 - 0.45 * (x + 1) / 2) - 25 * (x + 1) / 2,
    spur: (x, y) => { const u = (1 - x) / 2; return 90 * u + 16 * u * Math.cos(2.4 * Math.PI * y) + 10 * u * u; },
    steep: (x) => 100 * Math.pow((x + 1) / 2, 0.38) + 4 * Math.sin(x * 9) * (1 - (x + 1) / 2),
    flat: (x, y) => 6 * Math.sin(y * 3) * 0.2 + 70 * smooth(0.22, 0.75, Math.abs(y + 0.15 * Math.sin(x * 2.4))) + 3 * x };
  function contourPanel(pdf, f, x0, y0, w, h, step) {
    const N = 70, g = [], dx = w / N, dy = h / N; let lo = Infinity, hi = -Infinity;
    for (let j = 0; j <= N; j++) { g[j] = []; for (let i = 0; i <= N; i++) { const v = f(-1 + 2 * i / N, 1 - 2 * j / N); g[j][i] = v; lo = Math.min(lo, v); hi = Math.max(hi, v); } }
    pdf.setFillColor(238, 240, 232); pdf.rect(x0, y0, w, h, "F");
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {           // ombrage léger : éclairé du nord-ouest
      const sh = (g[j][i + 1] - g[j][i]) - (g[j + 1][i] - g[j][i]); const v = Math.round(238 - Math.max(-1, Math.min(1, sh / 6)) * 22); pdf.setFillColor(v, v + 1, v - 6); pdf.rect(x0 + i * dx, y0 + j * dy, dx + 0.05, dy + 0.05, "F"); }
    pdf.setDrawColor(20, 20, 20);
    for (let k = Math.ceil(lo / step); k * step <= hi; k++) { const L = k * step; pdf.setLineWidth(k % 5 === 0 ? 0.32 : 0.13);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const v = [g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]], P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], pts = [];
        for (let e = 0; e < 4; e++) { const a = v[e], b = v[(e + 1) % 4]; if ((a < L) !== (b < L)) { const t = (L - a) / (b - a), A = P[e], B = P[(e + 1) % 4]; pts.push([x0 + (A[0] + (B[0] - A[0]) * t) * dx, y0 + (A[1] + (B[1] - A[1]) * t) * dy]); } }
        if (pts.length === 2) pdf.line(...pts[0], ...pts[1]); else if (pts.length === 4) { pdf.line(...pts[0], ...pts[1]); pdf.line(...pts[2], ...pts[3]); } } }
    pdf.setDrawColor(0); pdf.setLineWidth(0.25); pdf.rect(x0, y0, w, h);
  }
  const TERR = {
    en: { sub: "READING TERRAIN FROM CONTOURS", intro: "Each example is a simplified model of the landform, drawn with contours and light shading (lit from the north-west). They are teaching diagrams, not real terrain: on the printed sheets the same shapes appear in the contours of your own area.",
      read: "Reading the lines", readT: "- A contour joins points of equal height. The interval between lines suits the terrain and is printed in the collar.\n- Every fifth line is an index contour: thicker, and numbered. The tops of the numbers face uphill.\n- Close lines: steep. Wide apart: gentle. None at all: flat.\n- Contours never cross. They stop at water and at roads, which are drawn over them.\n- The shading helps: slopes facing away from the light, which comes from the north-west, are darker.",
      cells: [["HILL", "Closed rings around high ground, the smallest at the top."], ["SADDLE", "The low point between two higher grounds: the contours bow toward each other like an hourglass. Roads and trails cross here."],
        ["RIDGE", "A line of high ground. Contours run along both sides and bend into U shapes pointing down the ridge."], ["VALLEY", "A stream course between higher ground. Where the contours cross the stream they form Vs that point upstream."],
        ["SPUR AND DRAW", "A spur runs down from higher ground; a draw is the shallow valley beside it. Us point down a spur, Vs point up a draw."], ["STEEP, GENTLE, CLIFF", "Crowded lines: steep; where they nearly merge, cliffs. Wider spacing: gentler."], ["FLAT GROUND", "No contours: the ground changes height by less than one interval."]],
      dep: "Depressions and heights", depT: "- A sinkhole or pit is a closed ring too, but the ground falls toward its middle. Our sheets do not mark depressions with ticks: read the numbers on the index lines around it, and the shading.\n- Heights are printed for named peaks, hilltops, benchmarks (BM) and road junctions: see the legend.\n- The five major terrain features: hill, saddle, valley, ridge, depression. The three minor: spur, draw, cliff.",
      title: "TERRAIN", foot: "TACTX MAP terrain guide · schematic landforms, 2D · generated" },
    fr: { sub: "LIRE LE RELIEF AVEC LES COURBES DE NIVEAU", intro: "Chaque exemple est un modèle simplifié du relief, dessiné avec des courbes et un ombrage léger (éclairé depuis le nord-ouest). Ce sont des schémas pédagogiques, pas du vrai terrain : sur les feuilles imprimées, les mêmes formes apparaissent dans les courbes de votre région.",
      read: "Lire les lignes", readT: "- Une courbe relie des points de même altitude. L'équidistance convient au terrain et figure dans le cartouche.\n- Une courbe sur cinq est maîtresse : plus épaisse, et numérotée. Le haut des chiffres regarde vers l'amont.\n- Lignes serrées : pente forte. Espacées : pente douce. Aucune : terrain plat.\n- Les courbes ne se croisent jamais. Elles s'arrêtent à l'eau et aux routes, dessinées par-dessus.\n- L'ombrage aide : les pentes opposées à la lumière, qui vient du nord-ouest, sont plus sombres.",
      cells: [["COLLINE", "Anneaux fermés autour d'un point haut, le plus petit au sommet."], ["COL", "Le point bas entre deux hauteurs : les courbes se rapprochent comme un sablier. Routes et sentiers y passent."],
        ["CRÊTE", "Une ligne de hauteurs. Les courbes longent les deux côtés et forment des U pointant vers le bas de la crête."], ["VALLÉE", "Le cours d'un ruisseau entre des hauteurs. Là où les courbes croisent le ruisseau, elles forment des V pointant vers l'amont."],
        ["ÉPERON ET COMBE", "Un éperon descend d'une hauteur ; une combe est la vallée peu profonde à côté. Les U pointent vers le bas d'un éperon, les V vers le haut d'une combe."], ["RAIDE, DOUX, FALAISE", "Lignes serrées : pente raide ; presque confondues : falaises. Plus espacées : plus doux."], ["TERRAIN PLAT", "Aucune courbe : l'altitude varie de moins d'une équidistance."]],
      dep: "Dépressions et altitudes", depT: "- Une doline ou un trou est aussi un anneau fermé, mais le sol descend vers son centre. Nos feuilles ne marquent pas les dépressions par des hachures : lisez les chiffres des courbes maîtresses autour, et l'ombrage.\n- Les altitudes sont imprimées pour les sommets nommés, sommets de colline, repères (BM) et croisements de routes : voir la légende.\n- Les cinq formes majeures : colline, col, vallée, crête, dépression. Les trois mineures : éperon, combe, falaise.",
      title: "RELIEF", foot: "Guide du relief TACTX MAP · formes schématiques, 2D · généré le" } };
  function terrain(pdf, o = {}) {
    const C = TERR[o.lang === "fr" ? "fr" : "en"], keys = ["hill", "saddle", "ridge", "valley", "spur", "steep", "flat"], pos = [[1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2]];
    logo(pdf); pdf.setTextColor(0); pdf.setFont("helvetica", "bold"); pdf.setFontSize(26); pdf.text(C.title, M, 22); pdf.setFontSize(6); pdf.text(C.sub, M, 27);
    P(pdf, C.intro, 70, 14, 112);
    const cw = 60, gap = 6, X = (c) => M + c * (cw + gap), Y = [38, 118, 198], PH = 60;
    H(pdf, C.read, X(0), Y[0]); P(pdf, C.readT, X(0), Y[0] + 6, cw, 6.2);
    C.cells.forEach(([t, cap], i) => { const [c, r] = pos[i]; H(pdf, t, X(c), Y[r] - 0.5); contourPanel(pdf, SURF[keys[i]], X(c), Y[r] + 4, cw, PH, 5); P(pdf, cap, X(c), Y[r] + PH + 8, cw, 6); });
    H(pdf, C.dep, X(2), Y[2]); P(pdf, C.depT, X(2), Y[2] + 6, cw, 6.2);
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(5); pdf.setTextColor(110); pdf.text(`${C.foot} ${o.date || ""} · ${o.host || ""}`, M, 275);
  }
  root.Legend = { legend, printing, terrain };

})(typeof window !== "undefined" ? window : globalThis);
