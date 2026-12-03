/* Langues de l'interface : français / anglais. Langue par défaut = celle du navigateur (navigator.languages), mémorisée si l'utilisateur choisit.
   Les chaînes anglaises servent de clés ; t(clé, ...args) remplace {0}, {1}… Sans DOM pour t() (testable en Node). */
(function (root) {
  const FR = {
    // en-tête, onglets, échelle
    "Town, ZIP, MGRS or lat, lon": "Ville, code postal, MGRS ou lat, lon", "Use my location": "Ma position", "Language": "Langue",
    "Print": "Imprimer", "Garmin": "Garmin", "ATAK": "ATAK", "Scale": "Échelle", "orienteering": "course d'orientation", "Portrait": "Portrait", "Landscape": "Paysage",
    "Pages": "Pages", "Clear all": "Tout effacer", "Undo": "Annuler", "Redo": "Rétablir", "Zoom to pages": "Zoom sur les pages",
    "Download": "Télécharger", "Share": "Partager", "Download Garmin KMZ": "Télécharger le KMZ Garmin", "Download ATAK KMZ": "Télécharger le KMZ ATAK",
    "Map": "Carte", "Units": "Unités", "Metric": "Métrique", "Imperial": "Impérial", "Labels": "Étiquettes", "Sparse": "Épars", "Full": "Complet", "Ink": "Encre", "Colour": "Couleur", "B&W": "N&B",
    "Hillshade": "Ombrage", "Off": "Désactivé", "Soft": "Doux", "Sharp": "Net", "Contours": "Courbes", "Secondary": "Secondaire", "Lat/Long": "Lat/Lon", "More layers": "Plus de couches",
    "Legend": "Légende", "Printing guide": "Guide d'impression", "Terrain guide": "Guide du relief",
    // couches
    "Tree cover": "Couvert forestier", "Flood zones (FEMA, USA)": "Zones inondables (FEMA, USA)", "Power lines": "Lignes électriques", "Pipelines": "Pipelines", "Buildings": "Bâtiments", "Marine chart": "Carte marine",
    "Terrain": "Relief", "Cover": "Occupation du sol", "Water": "Eau", "Transport": "Transport", "Structures": "Structures", "Places": "Lieux", "Grid": "Grille",
    "Peaks & hilltops": "Sommets et collines", "Terrain names": "Noms du relief", "Wetland, sand, rock": "Marais, sable, roche", "City colours": "Couleurs urbaines", "Military, cemetery, quarry": "Militaire, cimetière, carrière",
    "Water areas (vector)": "Surfaces d'eau (vectoriel)", "Intermittent streams": "Cours d'eau intermittents", "Flow arrows": "Flèches d'écoulement", "Water names": "Noms des eaux", "Ocean currents": "Courants océaniques",
    "Trade routes": "Routes commerciales", "Equator & tropics": "Équateur et tropiques", "Roads": "Routes", "Trails & tracks": "Sentiers et pistes", "Railways": "Voies ferrées", "Airfields": "Aérodromes",
    "Road names & shields": "Noms de routes et écussons", "Trail names": "Noms de sentiers", "Gates": "Portails", "Towers": "Tours", "Radio repeaters": "Relais radio", "Obstacles": "Obstacles", "Obstacle heights": "Hauteurs des obstacles",
    "Place names": "Noms de lieux", "Points of interest": "Points d'intérêt", "Landmarks": "Repères", "Survey marks": "Bornes géodésiques", "Parks & protected land": "Parcs et terres protégées", "Admin boundaries": "Limites administratives",
    "Boundary names": "Noms des limites", "Type words (quarry, landfill...)": "Mots de type (carrière, décharge…)", "MGRS grid lines": "Lignes de grille MGRS", "Grid numbers": "Numéros de grille",
    "Not available: no usable open data": "Indisponible : pas de données libres exploitables",
    // dynamiques
    "Each page {0} × {1} km on {2}.": "Chaque page : {0} × {1} km sur papier {2}.", "{0} page · About {1} s to render, {2} MB.": "{0} page · environ {1} s de rendu, {2} Mo.", "{0} pages · About {1} s to render, {2} MB.": "{0} pages · environ {1} s de rendu, {2} Mo.",
    "Remove page {0}": "Retirer la page {0}", "{0} {1}: click the map to pick pages": "{0} {1} : cliquez sur la carte pour choisir des pages", "portrait": "portrait", "landscape": "paysage",
    "Back to your {0} page at {1}": "Retour à votre {0} page à {1}", "Back to your {0} pages at {1}": "Retour à vos {0} pages à {1}",
    "ZOOM IN FOR CONTOURS": "ZOOMEZ POUR VOIR LES COURBES", "CONTOURS {0} {1} · ZOOM IN FOR PRINT DENSITY": "COURBES {0} {1} · ZOOMEZ POUR LA DENSITÉ D'IMPRESSION", "Map: Z{0}": "Carte : Z{0}",
    "Area too large (60 pages max).": "Zone trop grande (60 pages maximum).", "Favorites & history": "Favoris et historique", "Name (optional)": "Nom (facultatif)", "★ Save this view": "★ Enregistrer cette vue", "Favorites": "Favoris", "History": "Historique", "Clear history": "Effacer l'historique", "Use these settings as my defaults": "Définir ces réglages comme mes valeurs par défaut",
    "Saved to your favorites.": "Ajouté à vos favoris.", "No favorites yet.": "Aucun favori pour l'instant.", "No history yet.": "Aucun historique pour l'instant.", "Remove": "Retirer", "Sign in to keep your favorites and history on all your devices; for now they stay in this browser.": "Connectez-vous pour garder vos favoris et votre historique sur tous vos appareils ; pour l'instant ils restent dans ce navigateur.", "Sign in": "Se connecter", "Search": "Recherche", "PDF": "PDF", "Printed": "Impression", "Defaults saved to your account.": "Réglages enregistrés dans votre compte.", "{0} pages": "{0} pages", "{0} page": "{0} page", "Could not save: {0}": "Enregistrement impossible : {0}",
    "Place not found.": "Lieu introuvable.", "Search unavailable.": "Recherche indisponible.", "Location unavailable.": "Position indisponible.",
    "Link copied to the clipboard.": "Lien copié dans le presse-papiers.", "Copy this link:": "Copiez ce lien :", "Rendering page {0} of {1}…": "Rendu de la page {0} sur {1}…", "Render failed: {0}": "Échec du rendu : {0}",
    "PDF ready.": "PDF prêt.", "Print dialog opened (print at Actual size / 100 %).": "Fenêtre d'impression ouverte (imprimez en taille réelle / 100 %).", "Tile {0} of {1}…": "Tuile {0} sur {1}…", "KMZ ready.": "KMZ prêt.",
    "The export frame is larger than the view.": "Le cadre d'export est plus grand que la vue.", "Fit the frame": "Afficher le cadre", "Export frame (page {0})": "Cadre d'export (page {0})",
    "jsPDF not found (vendor/jspdf.umd.min.js not loaded)": "jsPDF introuvable (vendor/jspdf.umd.min.js non chargé)", "GN: {0}\nMN: {1}": "GN : {0}\nMN : {1}",
    "Urban: building detail (NATO urban / city plan)": "Urbain : détail des bâtiments (plan de ville OTAN)", "Urban: city plan, blocks and buildings": "Urbain : plan de ville, îlots et bâtiments", "Orienteering": "Course d'orientation", "USGS 7.5 minute": "USGS 7,5 minutes", "USGS": "USGS",
    "French army / IGN TOP 25, NATO tactical": "Armée française / IGN TOP 25, tactique OTAN", "French army / NATO tactical": "Armée française / tactique OTAN", "French army / NATO operational": "Armée française / opératif OTAN", "Operational / regional": "Opératif / régional", "NATO JOG / strategic": "OTAN JOG / stratégique",
    // v6 : papier, export, encres, outils
    "Paper": "Papier", "Sheet language": "Langue de la feuille", "Quality": "Qualité", "Draft": "Brouillon", "Standard": "Standard", "High": "Haute", "Assembly page": "Page d'assemblage",
    "Ruler & protractor sheet": "Planche règle et rapporteur", "Waypoint list (GPX/KML)": "Liste des points (GPX/KML)", "Cancel": "Annuler", "Retry": "Réessayer", "Eco": "Éco", "Night": "Nuit",
    "Eco saves ink; Night is red on black for red-light use. Applied to the PDF and the KMZ.": "Éco économise l'encre ; Nuit est rouge sur noir pour la lampe rouge. S'applique au PDF et au KMZ.",
    "Tools": "Outils", "Measure": "Mesurer", "Import GPX / KML": "Importer GPX / KML", "Clear track": "Effacer la trace", "Ruler & protractor": "Règle et rapporteur",
    "Local tile cache (offline)": "Cache local des tuiles (hors ligne)", "Save this area offline": "Enregistrer cette zone hors ligne",
    "Cancelled": "Annulé", "Imported {0}: {1} track(s), {2} point(s).": "{0} importé : {1} trace(s), {2} point(s).", "Could not read this GPX / KML file.": "Impossible de lire ce fichier GPX / KML.",
    "Measure: click points on the map.": "Mesure : cliquez des points sur la carte.", "Total: {0}": "Total : {0}", "Last leg: {0}": "Dernier tronçon : {0}", "Grid bearing: {0} ({1} mils)": "Gisement de grille : {0} ({1} mils)",
    "Magnetic bearing: {0} ({1} mils)": "Azimut magnétique : {0} ({1} mils)", "Magnetic bearing: —": "Azimut magnétique : —", "Last point: ": "Dernier point : ", "Undo point": "Retirer le point", "Clear": "Effacer", "Done": "Terminé",
    "Cache proxy not available here (use the Docker version).": "Cache indisponible ici (utilisez la version Docker).", "Pick pages first.": "Choisissez d'abord des pages.", "Too many tiles ({0}). Pick a smaller area.": "Trop de tuiles ({0}). Choisissez une zone plus petite.",
    "Cached {0} of {1} tiles…": "{0} tuiles sur {1} en cache…", "Area saved: {0} tiles ({1} failed).": "Zone enregistrée : {0} tuiles ({1} en échec).",
    "Layers off: {0}.": "Couches désactivées : {0}.", "All layers shown.": "Toutes les couches affichées.", "Marine chart on.": "Carte marine activée.", "START": "DÉPART", "END": "ARRIVÉE", "Flood zones": "Zones inondables"
  };
  /* paragraphes HTML (clés courtes) */
  const HTML = {
    pages: { en: "<b>Click</b> the map to pick a page, click again to drop it. <b>Shift-drag</b> picks a whole area. <b>Drag</b> a picked page to move it: its edges snap to nearby pages, otherwise it moves in 1 km steps. Arrow keys nudge the last page you touched.",
      fr: "<b>Cliquez</b> sur la carte pour choisir une page, recliquez pour la retirer. <b>Maj + glisser</b> choisit toute une zone. <b>Glissez</b> une page choisie pour la déplacer : ses bords s'accrochent aux pages voisines, sinon elle avance par pas de 1 km. Les flèches du clavier décalent la dernière page touchée." },
    print: { en: "US Letter. Print at <b>Actual size / 100 %</b>, then measure the km scale bar in the collar (100 mm at 1:25k). Keep this tab open while it renders.",
      fr: "US Letter. Imprimez en <b>taille réelle / 100 %</b>, puis mesurez la barre d'échelle km du cartouche (100 mm au 1:25k). Gardez cet onglet ouvert pendant le rendu." },
    garmin: { en: "Exports the pages as a <b>Garmin Custom Maps</b> KMZ (JPEG images up to 1024 px, 100 tiles max). Copy it to <code>Garmin/CustomMaps/</code> on the device.",
      fr: "Exporte les pages en KMZ <b>Garmin Custom Maps</b> (images JPEG jusqu'à 1024 px, 100 tuiles maximum). Copiez-le dans <code>Garmin/CustomMaps/</code> sur l'appareil." },
    atak: { en: "Exports the pages as a georeferenced-image <b>KMZ</b> (2048 px per page) to import into ATAK (Import Manager).",
      fr: "Exporte les pages en <b>KMZ</b> d'images géoréférencées (2048 px par page) à importer dans ATAK (Import Manager)." },
    docs: { en: "Legend: every map symbol, romers, reading a grid reference and the G–M angle, on one Letter page for the back of a map page. Printing: getting the scale right, paper, joining pages. Terrain: reading hills, ridges, valleys and saddles from the contours. Each opens here, with Print and Download PDF.",
      fr: "Légende : tous les symboles, les romers, la lecture d'une référence de grille et l'angle G–M, sur une page Letter pour le dos d'une carte. Impression : régler l'échelle, le papier, raccorder les pages. Relief : lire collines, crêtes, vallées et cols avec les courbes. Chacun s'ouvre ici, avec Imprimer et Télécharger le PDF." },
    credits: { en: "Data: OpenStreetMap contributors, OpenMapTiles, OpenFreeMap, AWS Terrain Tiles, FEMA, OpenSeaMap and others — credited on every page. Obstacle data is not for air navigation; flood zones are not an official FEMA determination.",
      fr: "Données : contributeurs OpenStreetMap, OpenMapTiles, OpenFreeMap, AWS Terrain Tiles, FEMA, OpenSeaMap et autres, mentionnés sur chaque page. Les obstacles ne servent pas à la navigation aérienne ; les zones inondables ne sont pas une détermination officielle de la FEMA." }
  };
  const detect = () => { const l = (typeof navigator !== "undefined" && ((navigator.languages && navigator.languages[0]) || navigator.language)) || "en"; return /^fr/i.test(l) ? "fr" : "en"; };
  let lang = "en";
  try { const s = root.localStorage && root.localStorage.getItem("lang"); lang = s === "fr" || s === "en" ? s : detect(); } catch { lang = detect(); }
  const tl = (l, s, ...a) => String(l === "fr" && FR[s] != null ? FR[s] : s).replace(/\{(\d+)\}/g, (_, i) => (a[+i] == null ? "" : a[+i]));       // traduction dans une langue donnée (langue de la feuille imprimée)
  const t = (s, ...a) => tl(lang, s, ...a);
  const h = (k) => HTML[k][lang] || HTML[k].en;
  const set = (l) => { lang = l === "fr" ? "fr" : "en"; try { root.localStorage && root.localStorage.setItem("lang", lang); } catch { /* stockage indisponible */ } };
  const get = () => lang;

  /* DOM : textes simples (nœuds texte), attributs, paragraphes data-ih */
  function apply(doc) {
    doc = doc || root.document; if (!doc || !doc.body) return;
    doc.documentElement.lang = lang;
    const SKIP = "script,style,[data-nt],[data-nt] *,option";
    const w = doc.createTreeWalker(doc.body, 4);
    const nodes = []; for (let n = w.nextNode(); n; n = w.nextNode()) if (n.nodeValue.trim() && !(n.parentElement && n.parentElement.closest(SKIP + ",[data-ih]"))) nodes.push(n);
    for (const n of nodes) { if (n.__en === undefined) n.__en = n.nodeValue; const m = n.__en.match(/^(\s*)([\s\S]*?)(\s*)$/); n.nodeValue = m[1] + t(m[2]) + m[3]; }
    doc.querySelectorAll("[data-ih]").forEach((el) => { el.innerHTML = h(el.dataset.ih); });
    for (const [attr, store] of [["placeholder", "enPh"], ["aria-label", "enAria"], ["title", "enTitle"]]) doc.querySelectorAll(`[${attr}]`).forEach((el) => { if (el.dataset[store] === undefined) el.dataset[store] = el.getAttribute(attr); el.setAttribute(attr, t(el.dataset[store])); });
    const sel = doc.getElementById("lang"); if (sel) sel.value = lang;
  }
  root.I18N = { t, tl, h, set, get, apply, FR, HTML, detect };
  if (typeof module !== "undefined") module.exports = root.I18N;
})(typeof window !== "undefined" ? window : globalThis);
