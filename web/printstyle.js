/* Style « impression » : restyle le style OpenMapTiles (OpenFreeMap) pour qu'il ressemble à la carte T.REX de référence
   et à la légende : bois verts, fond neutre, routes noires / rouges, eau bleu-gris, bâtiments sombres, icônes de la légende.
   Pur (sans DOM), testable en Node avec un style de test. À appeler AVANT StyleOpts.apply (qui masque ensuite selon les interrupteurs). */
(function (root) {
  const ICON_PREFIX = "ti-";
  const zw = (w, e = 0) => ["interpolate", ["exponential", 1.5], ["zoom"], 9, w * 0.3 + e, 13, w + e, 17, w * 3.4 + e];       // largeur de trait suivant le zoom
  const inCls = (...a) => ["in", ["get", "class"], ["literal", a]];
  const UNPAVED = ["in", ["get", "surface"], ["literal", ["unpaved", "gravel", "dirt", "ground", "sand", "grass", "compacted", "fine_gravel", "mud", "earth"]]];
  const NOTUN = ["!=", ["get", "brunnel"], "tunnel"], BRIDGE = ["==", ["get", "brunnel"], "bridge"], TUNNEL = ["==", ["get", "brunnel"], "tunnel"];
  const PRIV = ["in", ["get", "access"], ["literal", ["no", "private"]]];

  /* icône (nom dans ICONS) d'un POI OpenMapTiles : d'après class puis subclass ; "" = pas d'icône */
  const POI_BY_CLASS = { fire_station: "fire", police: "police", hospital: "hospital", doctors: "clinic", clinic: "clinic", dentist: "clinic", pharmacy: "clinic", school: "school", kindergarten: "school",
    college: "college", university: "college", post: "post", post_box: "post", prison: "prison", courthouse: "courthouse", town_hall: "courthouse", public_building: "courthouse", harbor: "marina", marina: "marina",
    ferry_terminal: "marina", campsite: "campground", camp_site: "campground", caravan_site: "campground", fuel: "fuel", picnic_site: "picnic", drinking_water: "drinking", viewpoint: "viewpoint", monument: "monument",
    castle: "monument", ruins: "monument", memorial: "monument", archaeological_site: "monument", cave_entrance: "cave", water_tower: "watertower", mine: "mine", adit: "mine", waterfall: "waterfall", spring: "spring",
    guidepost: "guidepost", trailhead: "trailhead", shelter: "cabin", alpine_hut: "cabin", wilderness_hut: "cabin", lodging: "", information: "" };
  const POI_BY_SUB = { christian: "church", muslim: "mosque", jewish: "synagogue", buddhist: "worship", hindu: "worship", shinto: "worship", sikh: "worship", taoist: "worship", multifaith: "worship",
    viewpoint: "viewpoint", guidepost: "guidepost", alpine_hut: "cabin", wilderness_hut: "cabin", hut: "cabin", shelter: "cabin", cabin: "cabin", lean_to: "cabin", monument: "monument", ruins: "monument", memorial: "monument",
    castle: "monument", waterfall: "waterfall", cave_entrance: "cave", spring: "spring", water_tower: "watertower", fuel: "fuel", drinking_water: "drinking", picnic_site: "picnic", camp_site: "campground", campsite: "campground",
    trailhead: "trailhead", mine: "mine", adit: "mine", heliport: "helipad", aerodrome: "airport", airport: "airport", marina: "marina", harbour: "marina" };
  const matchObj = (key, obj, fallback) => ["match", ["get", key], ...Object.entries(obj).flatMap(([k, v]) => [k, v ? ICON_PREFIX + v : ""]), fallback];
  const poiIconExpr = () => { const byClass = matchObj("class", POI_BY_CLASS, ""), bySub = matchObj("subclass", POI_BY_SUB, "");
    return ["case", ["==", ["get", "class"], "place_of_worship"], ["match", ["get", "subclass"], "muslim", ICON_PREFIX + "mosque", "jewish", ICON_PREFIX + "synagogue", "christian", ICON_PREFIX + "church", ICON_PREFIX + "worship"],
      ["!=", byClass, ""], byClass, bySub]; };

  /* icône d'un élément tactique (propriétés code / grp) */
  const tacIconExpr = () => ["case", ["==", ["get", "grp"], "radio"], ICON_PREFIX + "celltower",
    ["match", ["get", "code"], "T", ICON_PREFIX + "tower", "W", ICON_PREFIX + "wind", "C", ICON_PREFIX + "stack", "S", ICON_PREFIX + "silo", "R", ICON_PREFIX + "tank", "E", ICON_PREFIX + "watertower",
      "H", ICON_PREFIX + "hospital", "P", ICON_PREFIX + "police", "F", ICON_PREFIX + "fire", "e", ICON_PREFIX + "drinking", "s", ICON_PREFIX + "spring", "A", ICON_PREFIX + "cabin",
      "K", ICON_PREFIX + "fuel", "G", ICON_PREFIX + "cave", "V", ICON_PREFIX + "viewpoint", ""]];

  const setPaint = (l, p) => { l.paint = { ...(l.paint || {}), ...p }; };
  const idIs = (l, re) => re.test(l.id);

  function apply(style, o = {}) {
    const L = style.layers, vsrc = (L.find((l) => l["source-layer"] === "transportation") || L.find((l) => l["source-layer"]) || {}).source || "openmaptiles";
    const sl = (l) => l["source-layer"];
    // 1) remplacements : supprimer 3D, natural earth, POI, transport (refaits ci-dessous)
    const at = L.findIndex((l) => sl(l) === "transportation");
    const dropped = new Set(L.filter((l) => l.id === "building-3d" || l.type === "fill-extrusion" || sl(l) === "poi" || (sl(l) === "transportation" && (l.type !== "symbol" || /one_way/.test(l.id))) || l.id === "natural_earth").map((l) => l.id));
    const insertAt = at < 0 ? -1 : L.slice(0, at).filter((l) => !dropped.has(l.id)).length, kept = L.filter((l) => !dropped.has(l.id));
    L.length = 0; L.push(...kept);

    // 2) couleurs des surfaces
    for (const l of L) {
      if (l.type === "background") setPaint(l, { "background-color": "#f8f8f6" });
      else if (sl(l) === "landcover" && l.type === "fill") {
        if (idIs(l, /wood|forest/)) setPaint(l, { "fill-color": "#c4d5aa", "fill-opacity": 1 });
        else if (idIs(l, /grass|farm|crop|scrub|meadow/)) setPaint(l, { "fill-opacity": 0 });
        else if (idIs(l, /sand|beach/)) setPaint(l, { "fill-color": "#f3ead3", "fill-opacity": 0.9 });
        else if (idIs(l, /ice|glacier/)) setPaint(l, { "fill-color": "#eef4fb", "fill-opacity": 0.9 });
        else if (idIs(l, /wetland|swamp|marsh/)) setPaint(l, { "fill-color": "#cde0cc", "fill-opacity": 0.8 });
        else if (idIs(l, /rock|bare|scree/)) setPaint(l, { "fill-color": "#e4e2dc", "fill-opacity": 0.9 });
      } else if (sl(l) === "landuse" && (l.type === "fill" || l.type === "line")) {
        const fill = l.type === "fill";
        if (idIs(l, /residential|suburb|neighbo/)) fill && setPaint(l, { "fill-opacity": 0 });
        else if (idIs(l, /industrial|quarry|landfill/)) fill && setPaint(l, { "fill-color": "#e2ddef", "fill-opacity": 0.9 });
        else if (idIs(l, /commercial|retail/)) fill && setPaint(l, { "fill-color": "#f4e6da", "fill-opacity": 0.9 });
        else if (idIs(l, /hospital|school|college|univers/)) fill && setPaint(l, { "fill-color": "#efe8d2", "fill-opacity": 0.9 });
        else if (idIs(l, /cemetery/)) fill && setPaint(l, { "fill-color": "#f2f2ee", "fill-opacity": 1 });
        else if (idIs(l, /pitch|park|playground|garden/)) fill && setPaint(l, { "fill-color": "#d8e7cc", "fill-opacity": 0.9 });
        else if (idIs(l, /military/)) fill && setPaint(l, { "fill-color": "#f1d9e5", "fill-opacity": 0.55 });
      } else if (sl(l) === "park") {
        if (l.type === "fill") setPaint(l, { "fill-opacity": 0 });
        else if (l.type === "line") setPaint(l, { "line-color": "#8a5fb3", "line-width": zw(1.3), "line-opacity": 0.8 });
      } else if (sl(l) === "water" && l.type === "fill") setPaint(l, { "fill-color": "#86a0bf", "fill-opacity": 1 });
      else if (sl(l) === "waterway" && l.type === "line") setPaint(l, { "line-color": "#6f93bd" });
      else if (sl(l) === "aeroway") { if (l.type === "fill") setPaint(l, { "fill-color": "#e6e6e4" }); else if (l.type === "line") setPaint(l, { "line-color": "#9d9d9d" }); }
      else if (sl(l) === "building" && l.type === "fill") { delete l.maxzoom; delete l.minzoom; setPaint(l, { "fill-color": "#4a4d52", "fill-opacity": ["interpolate", ["linear"], ["zoom"], 12, 0, 13, 0.95], "fill-outline-color": "#35373a", "fill-antialias": true }); }
      else if (sl(l) === "boundary" && l.type === "line") setPaint(l, { "line-color": "#5b3a86", "line-dasharray": [6, 2, 1.5, 2], "line-width": zw(1.1) });
      else if (l.type === "symbol" && ["place", "transportation_name", "water_name", "mountain_peak"].includes(sl(l))) {
        const water = sl(l) === "water_name";
        setPaint(l, { "text-color": water ? "#1f3d73" : "#000000", "text-halo-color": "#ffffff", "text-halo-width": 1.6, "text-halo-blur": 0 });
      }
    }
    // couche d'eau : contour plus sombre
    const wi = L.findIndex((l) => sl(l) === "water" && l.type === "fill");
    if (wi >= 0) L.splice(wi + 1, 0, { id: "water_outline", type: "line", source: L[wi].source, "source-layer": "water", paint: { "line-color": "#4d7099", "line-width": zw(0.8) }, layout: { "line-join": "round" } });

    // 3) routes (refaites) : casings puis remplissages, pistes, sentiers, rail, ferry, ponts
    const S = (id, filter, paint, layout = {}) => ({ id, type: "line", source: vsrc, "source-layer": "transportation", filter, paint, layout: { "line-cap": "butt", "line-join": "round", ...layout } });
    const MAJ = inCls("motorway", "trunk", "primary", "secondary", "tertiary", "minor", "service");
    const roads = [
      S("road_tunnel", ["all", TUNNEL, MAJ], { "line-color": "#9a9a9a", "line-width": zw(1.2), "line-dasharray": [2, 1] }),
      S("road_bridge_casing", ["all", BRIDGE, inCls("motorway", "trunk", "primary", "secondary", "tertiary", "minor", "service")], { "line-color": "#777777", "line-width": zw(2.2, 1.6) }),
      S("road_minor_unpaved", ["all", NOTUN, inCls("minor", "service", "tertiary"), UNPAVED], { "line-color": "#000000", "line-width": zw(1.5) }),
      S("road_minor_unpaved_dash", ["all", NOTUN, inCls("minor", "service", "tertiary"), UNPAVED], { "line-color": "#ffffff", "line-width": zw(0.7), "line-dasharray": [3, 3] }),
      S("road_service", ["all", NOTUN, inCls("service"), ["!", UNPAVED]], { "line-color": "#000000", "line-width": zw(0.75) }),
      S("road_minor", ["all", NOTUN, inCls("minor"), ["!", UNPAVED]], { "line-color": "#000000", "line-width": zw(1.0) }),
      S("road_tertiary", ["all", NOTUN, inCls("tertiary"), ["!", UNPAVED]], { "line-color": "#000000", "line-width": zw(1.6) }),
      S("road_secondary_casing", ["all", NOTUN, inCls("secondary")], { "line-color": "#1e0509", "line-width": zw(2.6, 0.9) }),
      S("road_trunk_primary_casing", ["all", NOTUN, inCls("trunk", "primary", "motorway")], { "line-color": "#1e0509", "line-width": zw(3.2, 0.9) }),
      S("road_secondary", ["all", NOTUN, inCls("secondary")], { "line-color": "#8e1d3b", "line-width": zw(2.6) }),
      S("road_trunk_primary", ["all", NOTUN, inCls("trunk", "primary", "motorway")], { "line-color": "#c33a52", "line-width": zw(3.2) }),
      S("road_bridge_fill", ["all", BRIDGE, inCls("tertiary", "minor", "service")], { "line-color": "#000000", "line-width": zw(1.3) }),
      S("road_bridge_major", ["all", BRIDGE, inCls("motorway", "trunk", "primary", "secondary")], { "line-color": "#8e1d3b", "line-width": zw(2.8) }),
      S("road_track", ["all", NOTUN, inCls("track")], { "line-color": "#000000", "line-width": zw(0.9), "line-dasharray": [3, 2] }),
      S("road_path_priv", ["all", inCls("path", "pedestrian"), PRIV], { "line-color": "#8c8c8c", "line-width": zw(0.7), "line-dasharray": [2.5, 2.5] }),
      S("road_path", ["all", NOTUN, inCls("path", "pedestrian"), ["!", PRIV]], { "line-color": "#000000", "line-width": zw(0.75), "line-dasharray": [1.5, 1.5] }),
      S("road_rail", ["all", inCls("rail", "transit"), NOTUN], { "line-color": "#000000", "line-width": zw(1.5) }),
      S("road_rail_hatching", ["all", inCls("rail", "transit"), NOTUN], { "line-color": "#ffffff", "line-width": zw(0.8), "line-dasharray": [0.3, 1.7] }),
      S("road_ferry", ["==", ["get", "class"], "ferry"], { "line-color": "#5b86c6", "line-width": zw(0.9), "line-dasharray": [3, 2] })];
    L.splice(insertAt < 0 ? L.length : insertAt, 0, ...roads);

    // 4) POI (icônes de la légende) + noms, sommets (triangle brun, nom, altitude)
    const beforeLabels = L.findIndex((l) => l.type === "symbol");
    const sym = [
      { id: "poi_icon", type: "symbol", source: vsrc, "source-layer": "poi", filter: ["!=", poiIconExpr(), ""],
        layout: { "icon-image": poiIconExpr(), "icon-size": 1, "icon-allow-overlap": false, "symbol-sort-key": ["coalesce", ["get", "rank"], 99], "text-field": ["coalesce", ["get", "name:latin"], ["get", "name"]], "text-font": ["Noto Sans Bold"],
          "text-size": 9, "text-anchor": "left", "text-offset": [1.1, 0], "text-max-width": 7, "text-optional": true },
        paint: { "text-color": "#000", "text-halo-color": "#fff", "text-halo-width": 1.6 } },
      { id: "peak_icon", type: "symbol", source: vsrc, "source-layer": "mountain_peak", minzoom: 11, filter: ["has", "name"],
        layout: { "icon-image": ICON_PREFIX + "peak", "icon-size": 1, "text-field": ["concat", ["coalesce", ["get", "name:latin"], ["get", "name"]], "\n", ["to-string", ["coalesce", ["get", "ele"], ""]]], "text-font": ["Noto Sans Italic"], "text-size": 8.5,
          "text-anchor": "top", "text-offset": [0, 0.5], "text-max-width": 8 }, paint: { "text-color": "#6b4a2b", "text-halo-color": "#fff", "text-halo-width": 1.5 } }];
    L.splice(beforeLabels < 0 ? L.length : beforeLabels, 0, ...sym);
    for (const l of L) if (l.type === "symbol" && sl(l) === "mountain_peak" && l.id !== "peak_icon") l.layout = { ...(l.layout || {}), visibility: "none" };    // doublon du style de base
    return style;
  }
  const names = ["church", "mosque", "fire", "hospital", "school", "post", "prison", "cabin", "marina", "viewpoint", "guidepost", "watertower", "waterfall", "cave", "landmark", "synagogue", "worship", "police", "clinic", "college",
    "courthouse", "campground", "monument", "drinking", "fuel", "picnic", "spring", "trailhead", "mine", "airport", "helipad", "stack", "silo", "crane", "oilrig", "obstacle", "tank", "wind", "damobs", "solar", "tower", "celltower",
    "repeater", "heightobs", "trig", "peak", "saddle", "pole"];
  root.PrintStyle = { apply, tacIconExpr, poiIconExpr, ICON_PREFIX, names, zw };
  if (typeof module !== "undefined") module.exports = root.PrintStyle;
})(typeof window !== "undefined" ? window : globalThis);
