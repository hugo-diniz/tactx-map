/* Le style d'impression produit-il un style valide (spécification MapLibre) ? */
const fs = require("fs"), assert = require("assert"), { validateStyleMin } = require("@maplibre/maplibre-gl-style-spec");
require("../web/styleopts.js"); const PS = require("../web/printstyle.js"), SO = globalThis.StyleOpts;
const base = JSON.parse(fs.readFileSync(__dirname + "/liberty.sample.json", "utf8"));
const o = { ...SO.DEFAULTS, obsth: 1 };
const st = structuredClone(base); PS.apply(st, o); SO.apply(st, o);
const ids = st.layers.map((l) => l.id), uniq = new Set(ids); assert.strictEqual(uniq.size, ids.length, "ids uniques");
["road_minor", "road_secondary", "road_trunk_primary", "road_track", "road_path", "road_rail", "poi_icon", "peak_icon", "water_outline"].forEach((i) => assert(ids.includes(i), "couche " + i));
assert(!st.layers.some((l) => l.type === "fill-extrusion"), "3D retirée");
const bl = st.layers.find((l) => l.id === "building"); assert(bl && bl.maxzoom === undefined && bl.minzoom === undefined, "bâtiments visibles à tout zoom");
assert(!st.layers.some((l) => l["source-layer"] === "transportation" && /^(road|bridge|tunnel)_(motorway|link|minor_casing|path_pedestrian|street)/.test(l.id)), "anciennes routes retirées");
// ajout des couches de l'application (tactique) pour valider aussi leurs expressions
st.sources.tac = { type: "geojson", data: { type: "FeatureCollection", features: [] } };
st.layers.push({ id: "tac-ic", type: "symbol", source: "tac", filter: ["all", ["in", ["get", "grp"], ["literal", ["tower"]]], ["!=", PS.tacIconExpr(), ""]], layout: { "icon-image": PS.tacIconExpr(), "text-field": ["get", "name"], "text-font": ["Noto Sans Bold"] } });
st.layers.push({ id: "building-3d", type: "fill-extrusion", source: "openmaptiles", "source-layer": "building", minzoom: 13, layout: { visibility: "none" }, paint: { "fill-extrusion-color": "#4a4d52", "fill-extrusion-height": ["max", 4, ["to-number", ["coalesce", ["get", "render_height"], 6]]], "fill-extrusion-base": ["to-number", ["coalesce", ["get", "render_min_height"], 0]], "fill-extrusion-opacity": 1, "fill-extrusion-vertical-gradient": true } });
const errs = validateStyleMin(st); if (errs.length) { console.error(errs.slice(0, 8)); process.exit(1); }
// toutes les icônes référencées existent
require("../web/icons.js"); const have = Object.keys(globalThis.ICONS); PS.names.forEach((n) => assert(have.includes(n), "icône manquante " + n));
const refd = JSON.stringify([PS.poiIconExpr(), PS.tacIconExpr()]).match(/ti-[a-z]+/g); [...new Set(refd)].forEach((n) => assert(have.includes(n.slice(3)), "icône inconnue " + n));
console.log("printstyle OK :", st.layers.length, "couches,", have.length, "icônes");
