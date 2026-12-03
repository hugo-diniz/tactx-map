/* Interrupteurs de couches : masque ou filtre les couches d'un style OpenMapTiles selon leur source-layer. Pur, testable en Node. */
(function (root) {
  const LAYERS = [ // [groupe, [[clé, libellé, supporté]]]
    ["Terrain", [["peaks", "Peaks & hilltops", 1], ["tnamesT", "Terrain names", 0]]],
    ["Cover", [["cwet", "Wetland, sand, rock", 1], ["ccity", "City colours", 1], ["cmil", "Military, cemetery, quarry", 1]]],
    ["Water", [["wareas", "Water areas (vector)", 1], ["wint", "Intermittent streams", 1], ["wflow", "Flow arrows", 0], ["wnames", "Water names", 1], ["wcur", "Ocean currents", 0], ["wtrade", "Trade routes", 0], ["equ", "Equator & tropics", 1]]],
    ["Transport", [["roads", "Roads", 1], ["trails", "Trails & tracks", 1], ["rail", "Railways", 1], ["air", "Airfields", 1], ["rnames", "Road names & shields", 1], ["tnames", "Trail names", 1], ["gates", "Gates", 1]]],
    ["Structures", [["towers", "Towers", 1], ["repeaters", "Radio repeaters", 1], ["obst", "Obstacles", 1], ["obsth", "Obstacle heights", 1]]],
    ["Places", [["pnames", "Place names", 1], ["poi", "Points of interest", 1], ["landm", "Landmarks", 1], ["survey", "Survey marks", 1], ["parks", "Parks & protected land", 1], ["admin", "Admin boundaries", 1], ["bnames", "Boundary names", 1], ["ptype", "Type words (quarry, landfill...)", 0]]],
    ["Grid", [["gridl", "MGRS grid lines", 1], ["gridn", "Grid numbers", 1]]]];
  const DEFAULTS = { trees: 1, flood: 1, power: 1, pipe: 1, bld: 1, marine: 0 };
  LAYERS.forEach(([, items]) => items.forEach(([k, , ok]) => { DEFAULTS[k] = ok ? 1 : 0; }));
  // masquage : [clé, prédicat(l) -> vrai si la couche dépend de cette clé]
  const RULES = [
    ["trees", (l) => /(^|_)(wood|forest)/.test(l.id)],
    ["bld", (l) => l["source-layer"] === "building"],
    ["peaks", (l) => l["source-layer"] === "mountain_peak" || /peak|summit|volcano/.test(l.id)],
    ["cwet", (l) => l["source-layer"] === "landcover" && /wetland|sand|rock|bare|scree/.test(l.id)],
    ["ccity", (l) => l["source-layer"] === "landuse" && !/cemetery|military|quarry|landfill/.test(l.id)],
    ["cmil", (l) => l["source-layer"] === "landuse" && /cemetery|military|quarry|landfill/.test(l.id)],
    ["wareas", (l) => l["source-layer"] === "water" && l.type === "fill"],
    ["wint", (l) => /^waterway_(other|stream|ditch|drain|intermittent)/.test(l.id)],
    ["wnames", (l) => /water_name/.test(l.id) || l["source-layer"] === "water_name"],
    ["roads", (l) => l["source-layer"] === "transportation" && !/rail|transit|path|pedestrian/.test(l.id)],
    ["trails", (l) => l["source-layer"] === "transportation" && /path|pedestrian/.test(l.id)],
    ["rail", (l) => l["source-layer"] === "transportation" && /rail|transit/.test(l.id)],
    ["air", (l) => l["source-layer"] === "aeroway" || /airport|aerodrome/.test(l.id)],
    ["pnames", (l) => l["source-layer"] === "place" && !/^(country|state|continent)/.test(l.id)],
    ["bnames", (l) => l["source-layer"] === "place" && /^(country|state|continent)/.test(l.id)],
    ["poi", (l) => l["source-layer"] === "poi"],
    ["parks", (l) => l["source-layer"] === "park"],
    ["admin", (l) => l["source-layer"] === "boundary"]];
  const hide = (l) => { l.layout = { ...(l.layout || {}), visibility: "none" }; };
  const andFilter = (l, f) => { l.filter = l.filter ? ["all", l.filter, f] : f; };

  function apply(style, o) {
    const on = (k) => o[k] !== false && o[k] !== 0;
    const hidden = [];
    for (const l of style.layers) for (const [k, pred] of RULES) if (!on(k) && pred(l)) { hide(l); hidden.push(l.id); break; }
    for (const l of style.layers) if (l["source-layer"] === "transportation_name" && !(l.layout && l.layout.visibility === "none")) {      // noms de routes / de sentiers
      const shield = /shield/.test(l.id);
      if (!on("rnames") && !on("tnames")) { hide(l); hidden.push(l.id); }
      else if (on("rnames") && !on("tnames")) andFilter(l, ["!in", "class", "path", "track"]);
      else if (!on("rnames") && on("tnames")) { if (shield) { hide(l); hidden.push(l.id); } else andFilter(l, ["in", "class", "path", "track"]); } }
    if (o.labels === "sparse") for (const l of style.layers) if (/^poi/.test(l.id)) hide(l);
    return hidden;
  }
  // groupes de points tactiques visibles (propriété « grp » des symboles Overpass)
  const tacGroups = (o) => { const on = (k) => o[k] !== false && o[k] !== 0, g = [];
    if (on("towers")) g.push("tower"); if (on("repeaters")) g.push("radio"); if (on("obst")) g.push("obst"); if (on("poi")) g.push("svc");
    if (on("landm")) g.push("land"); if (on("survey")) g.push("survey"); if (on("gates")) g.push("gate"); if (on("cmil")) g.push("mil"); if (on("power")) g.push("power");
    return g; };
  root.StyleOpts = { LAYERS, DEFAULTS, apply, tacGroups };
  if (typeof module !== "undefined") module.exports = root.StyleOpts;
})(typeof window !== "undefined" ? window : globalThis);
