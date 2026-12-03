const $ = (id) => document.getElementById(id), t = I18N.t;
const { frame } = PDFLayout, SO = StyleOpts;
const DEF = Object.fromEntries(Object.entries(SO.DEFAULTS).map(([k, v]) => [k, !!v]));
const S = { tab: "print", scale: 25000, orient: "portrait", units: "metric", labels: "full", ink: "colour", hill: "soft", cont: "sparse", sec: "off", paper: "letter", qual: "std", slang: null, xover: true, xtools: false, xwpt: true,
  ...DEF, three: false, gpx: null, pages: [], last: -1, sets: {} };
const SCALES = { 5000: "1:5,000", 10000: "1:10,000", 15000: "1:15,000", 24000: "1:24,000", 25000: "1:25,000", 48000: "1:48,000", 50000: "1:50,000", 100000: "1:100,000", 200000: "1:200,000", 250000: "1:250,000" };
const CI = { 5000: 5, 10000: 5, 15000: 10, 24000: 20, 25000: 20, 48000: 40, 50000: 40, 100000: 40, 200000: 100, 250000: 100 };          // équidistance (m)
const PAPERS = { letter: "US Letter", a4: "A4", a3: "A3" };
/* cache local (nginx) : les tuiles passent par /p/… et sont conservées, la carte fonctionne alors sans réseau pour les zones déjà vues */
const ROOT = (document.currentScript && document.currentScript.src ? document.currentScript.src : location.href).replace(/map\/[^\/]*$/, "");   // racine du site (sous-dossier possible : GitHub Pages)
const OFFLINE = (() => { try { return localStorage.getItem("offline") === "1"; } catch { return false; } })();
const STYLE_URL = OFFLINE ? ROOT + "p/ofm/styles/liberty" : "https://tiles.openfreemap.org/styles/liberty";
const TERR = OFFLINE ? ROOT + "p/terr/{z}/{x}/{y}.png" : "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
const FLOOD = "https://hazards.fema.gov/arcgis/services/public/NFHLWMS/MapServer/WMSServer?service=WMS&request=GetMap&layers=12&crs=EPSG:3857&format=image/png&width=256&height=256&version=1.3.0&styles=&TRANSPARENT=TRUE&bbox={bbox-epsg-3857}";
const SEAMARK = OFFLINE ? ROOT + "p/sea/{z}/{x}/{y}.png" : "https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png";
const gs = (id) => { try { return map.getSource(id); } catch { return null; } };
const FC = (f = []) => ({ type: "FeatureCollection", features: f });
let INFRA = { power: FC(), pipe: FC(), tac: FC(), tacArea: FC() }, GRID = { lines: FC(), labels: FC() };
const TAC_KEYS = ["towers", "repeaters", "obst", "poi", "landm", "survey", "gates", "cmil", "power"];
const needTac = (f) => TAC_KEYS.some((k) => f[k]);

const dem = new mlcontour.DemSource({ url: TERR, encoding: "terrarium", maxzoom: 14, worker: true });
dem.setupMaplibre(maplibregl);

/* ---------- icônes de la légende (sprites ti-*), chargées une fois et ajoutées à la demande ---------- */
const ICON_IMG = {}, ICON_PR = 300 / 96;
const ICONS_READY = Promise.all(Object.entries(window.ICONS || {}).map(([n, d]) => new Promise((r) => { const im = new Image(); im.onload = () => { ICON_IMG["ti-" + n] = im; r(); }; im.onerror = r; im.src = d; })));
const useIcons = (m) => m.on("styleimagemissing", (e) => { const im = ICON_IMG[e.id]; if (im && !m.hasImage(e.id)) m.addImage(e.id, im, { pixelRatio: ICON_PR }); });

/* ---------- style ---------- */
let BASE;
const contInterval = (o) => { const iv = o.cont === "off" ? 0 : o.cont === "full" ? CI[o.scale] / 2 : CI[o.scale];
  return o.units === "imperial" ? Math.max(10, Math.round(iv * 3.28084 / 10) * 10) : iv; };
async function buildStyle(o, infra = INFRA, preview = false) {
  BASE ||= await (await fetch(STYLE_URL)).json();
  const st = structuredClone(BASE), L = st.layers, ft = o.units === "imperial", ivu = o.cont === "off" ? 0 : contInterval(o);
  PrintStyle.apply(st, o); SO.apply(st, o);
  const beforeSymbol = () => { const i = L.findIndex((l) => l.type === "symbol"); return i < 0 ? L.length : i; };
  st.sources.dem = { type: "raster-dem", tiles: [TERR], encoding: "terrarium", tileSize: 256, maxzoom: 15 };
  for (const k of ["power", "pipe", "tac", "tacArea"]) st.sources[k] = { type: "geojson", data: infra[k] };
  if (o.hill !== "off" && o.ink !== "eco" && o.ink !== "night") L.splice(Math.max(0, L.findIndex((l) => l.type === "line")), 0, { id: "hs", type: "hillshade", source: "dem",
    paint: { "hillshade-exaggeration": o.hill === "sharp" ? 0.8 : 0.45, "hillshade-shadow-color": "#4a5148", "hillshade-accent-color": "#6e756b", "hillshade-highlight-color": "#ffffff" } });
  if (o.flood) { st.sources.flood = { type: "raster", tiles: [FLOOD], tileSize: 256, maxzoom: 19 };
    L.splice(beforeSymbol(), 0, { id: "flood", type: "raster", source: "flood", paint: { "raster-opacity": 0.55 } }); }
  if (o.marine) { st.sources.seamark = { type: "raster", tiles: [SEAMARK], tileSize: 256, maxzoom: 18 };
    L.splice(beforeSymbol(), 0, { id: "seamark", type: "raster", source: "seamark" }); }
  if (ivu) {
    const thresholds = Object.fromEntries([8, 9, 10, 11, 12, 13, 14, 15, 16].map((z) => [z, [ivu, ivu * 5]]));
    st.sources.contours = { type: "vector", maxzoom: 16, tiles: [dem.contourProtocolUrl({ multiplier: ft ? 3.28084 : 1, thresholds,
      contourLayer: "contours", elevationKey: "ele", levelKey: "level", extent: 4096, buffer: 1 })] };
    const src = { source: "contours", "source-layer": "contours" };
    L.splice(beforeSymbol(), 0,
      { id: "c-minor", type: "line", ...src, filter: ["==", ["get", "level"], 0], paint: { "line-color": "#b87c3c", "line-width": 0.5, "line-opacity": 0.95 } },
      { id: "c-major", type: "line", ...src, filter: ["==", ["get", "level"], 1], paint: { "line-color": "#a86a2a", "line-width": 1.05 } },
      { id: "c-label", type: "symbol", ...src, filter: ["==", ["get", "level"], 1],
        layout: { "symbol-placement": "line", "text-field": ["to-string", ["get", "ele"]], "text-font": ["Noto Sans Bold"], "text-size": 9 },
        paint: { "text-color": "#8a5a24", "text-halo-color": "#fff", "text-halo-width": 1.3 } });
  }
  if (o.power) L.splice(beforeSymbol(), 0, { id: "power", type: "line", source: "power", paint: { "line-color": "#8a1f2d", "line-width": 1.2, "line-dasharray": [4, 2] } });
  if (o.pipe) L.splice(beforeSymbol(), 0, { id: "pipe", type: "line", source: "pipe", paint: { "line-color": "#6b3fa0", "line-width": 1.4, "line-dasharray": [1, 1.5] } });
  if (o.equ) { st.sources.equ = { type: "geojson", data: FC([["Equator", 0], ["Tropic of Cancer", 23.4366], ["Tropic of Capricorn", -23.4366]].map(([name, lat]) =>
      ({ type: "Feature", properties: { name }, geometry: { type: "LineString", coordinates: [-180, -120, -60, 0, 60, 120, 180].map((x) => [x, lat]) } }))) };
    L.push({ id: "equ", type: "line", source: "equ", paint: { "line-color": "#b3261e", "line-width": 1, "line-dasharray": [6, 3] } },
      { id: "equ-l", type: "symbol", source: "equ", layout: { "symbol-placement": "line", "text-field": ["get", "name"], "text-font": ["Noto Sans Italic"], "text-size": 10 }, paint: { "text-color": "#b3261e", "text-halo-color": "#fff", "text-halo-width": 1.2 } }); }
  const tg = SO.tacGroups(o), inG = ["in", ["get", "grp"], ["literal", tg]];
  if (tg.includes("mil")) L.splice(beforeSymbol(), 0,
    { id: "tac-area", type: "fill", source: "tacArea", paint: { "fill-color": "#c2185b", "fill-opacity": 0.12 } },
    { id: "tac-area-l", type: "line", source: "tacArea", paint: { "line-color": "#c2185b", "line-width": 1.2, "line-dasharray": [3, 2] } });
  if (tg.length) L.push({ id: "tac-ic", type: "symbol", source: "tac", filter: ["all", inG, ["!=", PrintStyle.tacIconExpr(), ""]],
      layout: { "icon-image": PrintStyle.tacIconExpr(), "icon-size": 1, "icon-allow-overlap": true, "icon-ignore-placement": true, "text-field": o.obsth ? ["case", ["has", "h"], ["concat", ["to-string", ["get", "h"]], "m"], ["get", "name"]] : ["get", "name"],
        "text-font": ["Noto Sans Bold"], "text-size": 8.5, "text-anchor": "left", "text-offset": [1.1, 0], "text-optional": true, "text-max-width": 8 }, paint: { "text-color": "#000", "text-halo-color": "#fff", "text-halo-width": 1.5 } },
    { id: "tac-txt", type: "symbol", source: "tac", filter: ["all", inG, ["==", PrintStyle.tacIconExpr(), ""]],
      layout: { "text-field": ["match", ["get", "code"], "Ps", "Substation", "BM", "× BM", "M", "", ["get", "code"]], "text-font": ["Noto Sans Italic"], "text-size": 8.5, "text-allow-overlap": true, "text-ignore-placement": true },
      paint: { "text-color": "#000", "text-halo-color": "#fff", "text-halo-width": 1.5 } });
  if (o.bld && o.scale <= 10000) { const bi = L.findIndex((l) => l["source-layer"] === "building"), bs = bi >= 0 ? L[bi].source : "openmaptiles";          // échelles urbaines : contour fin des bâtiments pour les distinguer un à un
    L.splice(bi < 0 ? L.length : bi + 1, 0, { id: "building-edge", type: "line", source: bs, "source-layer": "building", minzoom: 13, paint: { "line-color": "#15171a", "line-width": ["interpolate", ["linear"], ["zoom"], 14, 0.4, 17, 1] } }); }
  st.sources.gpx = { type: "geojson", data: o.gpx || FC() };                // trace / points importés (GPX, KML), aussi dans le PDF
  L.push({ id: "gpx-case", type: "line", source: "gpx", filter: ["==", "$type", "LineString"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#fff", "line-width": 6, "line-opacity": 0.9 } },
    { id: "gpx-line", type: "line", source: "gpx", filter: ["==", "$type", "LineString"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#d4006a", "line-width": 3 } },
    { id: "gpx-pt", type: "circle", source: "gpx", filter: ["==", "$type", "Point"], paint: { "circle-radius": 5.5, "circle-color": "#d4006a", "circle-stroke-color": "#fff", "circle-stroke-width": 2 } },
    { id: "gpx-txt", type: "symbol", source: "gpx", filter: ["==", "$type", "Point"], layout: { "text-field": ["get", "name"], "text-font": ["Noto Sans Bold"], "text-size": 11, "text-anchor": "left", "text-offset": [0.9, 0], "text-optional": true, "text-max-width": 10 },
      paint: { "text-color": "#8a0046", "text-halo-color": "#fff", "text-halo-width": 2 } });
  if (preview) {                                              // bâtiments en volume (vue 3D) : gris foncé, hauteur OSM
    const bi = L.findIndex((l) => l["source-layer"] === "building"), bs = bi >= 0 ? L[bi].source : "openmaptiles", show = o.bld && o.three;
    L.splice(bi < 0 ? L.length : bi + 1, 0, { id: "building-3d", type: "fill-extrusion", source: bs, "source-layer": "building", minzoom: 13, layout: { visibility: show ? "visible" : "none" },
      paint: { "fill-extrusion-color": "#4a4d52", "fill-extrusion-height": ["max", 4, ["to-number", ["coalesce", ["get", "render_height"], 6]]], "fill-extrusion-base": ["to-number", ["coalesce", ["get", "render_min_height"], 0]], "fill-extrusion-opacity": 1, "fill-extrusion-vertical-gradient": true } });
    if (show) L.forEach((l) => { if (l.id === "building") l.layout = { ...(l.layout || {}), visibility: "none" }; }); }
  if (preview) {                                              // grille MGRS de l'aperçu (le PDF la dessine en vectoriel)
    st.sources.grid = { type: "geojson", data: GRID.lines }; st.sources.gridl = { type: "geojson", data: GRID.labels };
    if (o.gridl) L.push({ id: "grid", type: "line", source: "grid", paint: { "line-color": "#111", "line-width": 0.9, "line-opacity": 0.8 } });
    if (o.gridn) L.push({ id: "grid-n", type: "symbol", source: "gridl", layout: { "text-field": ["get", "t"], "text-font": ["Noto Sans Bold"], "text-size": 11, "text-allow-overlap": true }, paint: { "text-color": "#111", "text-halo-color": "#fff", "text-halo-width": 2 } });
  }
  return st;
}

/* ---------- Overpass : éléments tactiques, lignes électriques, pipelines ---------- */
const TAC = { // type -> [code, couleur, groupe]
  tower: ["T", "#222", "tower"], mast: ["T", "#222", "tower"], water_tower: ["E", "#0b6fb3", "tower"], comm: ["T", "#222", "radio"], chimney: ["C", "#555", "obst"], silo: ["S", "#7a5a00", "obst"], tank: ["R", "#7a5a00", "obst"],
  wind: ["W", "#00796b", "obst"], substation: ["Ps", "#8a1f2d", "power"], military: ["M", "#c2185b", "mil"], hospital: ["H", "#d32f2f", "svc"], police: ["P", "#1a3d8f", "svc"], fire: ["F", "#d32f2f", "svc"],
  water: ["e", "#0b6fb3", "svc"], spring: ["s", "#0b6fb3", "svc"], shelter: ["A", "#5d4037", "svc"], fuel: ["K", "#7a5a00", "svc"], cave: ["G", "#5d4037", "land"], view: ["V", "#333", "land"],
  survey: ["BM", "#333", "survey"], gate: ["⊓", "#444", "gate"] };
const tacKind = (t) => t.military ? "military" : t.barrier === "gate" ? "gate" : t.man_made === "survey_point" ? "survey" : t.man_made === "water_tower" ? "water_tower" : t.man_made === "chimney" ? "chimney" : t.man_made === "silo" ? "silo"
  : /storage_tank/.test(t.man_made || "") ? "tank" : t.man_made === "communications_tower" || t["tower:type"] === "communication" ? "comm" : t.man_made === "mast" ? "mast" : t.man_made === "tower" ? "tower"
  : t.power === "generator" ? "wind" : t.power === "substation" ? "substation" : t.amenity === "hospital" ? "hospital" : t.amenity === "police" ? "police" : t.amenity === "fire_station" ? "fire"
  : t.amenity === "drinking_water" ? "water" : t.amenity === "shelter" ? "shelter" : t.amenity === "fuel" ? "fuel" : t.natural === "spring" ? "spring" : t.natural === "cave_entrance" ? "cave" : t.tourism === "viewpoint" ? "view" : null;
const infraCache = new Map();
async function fetchInfra([w, s, e, n], f = S) {
  if (e - w > 0.6 || n - s > 0.6) return { power: FC(), pipe: FC(), tac: FC(), tacArea: FC() };          // emprise trop grande (petites échelles) : requête inutile et trop lourde
  const tac = needTac(f), key = [w, s, e, n].map((v) => v.toFixed(2)).join() + [f.power, f.pipe, tac].join();
  if (infraCache.has(key)) return infraCache.get(key);
  const out = { power: FC(), pipe: FC(), tac: FC(), tacArea: FC() }, bb = `(${s},${w},${n},${e})`, parts = [];
  if (f.power) parts.push(`way["power"="line"]${bb};`);
  if (f.pipe) parts.push(`way["man_made"="pipeline"]${bb};`);
  if (tac) parts.push(`nwr["man_made"~"^(tower|mast|water_tower|chimney|silo|storage_tank|communications_tower|survey_point)$"]${bb};nwr["power"~"^(generator|substation)$"]${bb};`
    + `nwr["amenity"~"^(hospital|police|fire_station|drinking_water|shelter|fuel)$"]${bb};nwr["natural"~"^(spring|cave_entrance)$"]${bb};nwr["tourism"="viewpoint"]${bb};`
    + `node["barrier"="gate"]${bb};nwr["landuse"="military"]${bb};nwr["military"]${bb};`);
  if (!parts.length) return out;
  try {
    const q = `[out:json][timeout:25];(${parts.join("")});out center geom 4000;`;
    const j = await (await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: "data=" + encodeURIComponent(q), signal: AbortSignal.timeout ? AbortSignal.timeout(25000) : undefined })).json();
    for (const el of j.elements || []) { const t = el.tags || {}, g = el.geometry, ll = (g || []).map((x) => [x.lon, x.lat]);
      if (t.power === "line" && g) { out.power.features.push({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: ll } }); continue; }
      if (t.man_made === "pipeline" && g) { out.pipe.features.push({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: ll } }); continue; }
      const kind = tacKind(t); if (!kind) continue; const c = el.type === "node" ? { lon: el.lon, lat: el.lat } : el.center; if (!c) continue;
      if (kind === "military" && g && g.length > 3 && g[0].lat === g[g.length - 1].lat && g[0].lon === g[g.length - 1].lon)
        out.tacArea.features.push({ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [ll] } });
      const h = parseFloat(t.height || t["tower:height"]), [code, color, grp] = TAC[kind];
      out.tac.features.push({ type: "Feature", properties: { code, color, grp, ...(h ? { h: Math.round(h) } : {}), name: t.name || "" }, geometry: { type: "Point", coordinates: [c.lon, c.lat] } }); }
    infraCache.set(key, out);
  } catch (err) { console.warn("Overpass indisponible", err); }
  return out;
}

/* ---------- pages ---------- */
const dims = () => { const { W, H } = frame(S.paper, S.orient); return [W / 1000 * S.scale, H / 1000 * S.scale]; };
const pageCorners = (p) => { const [w, h] = dims(); return [[0, 0], [w, 0], [w, h], [0, h], [0, 0]].map(([a, b]) => Geo.fromUTM(p.e + a, p.n + b, p.zone, p.south)); };
const pageCenter = (p) => { const [w, h] = dims(); return Geo.fromUTM(p.e + w / 2, p.n + h / 2, p.zone, p.south); };
const pageId = (p) => { const [, lat] = Geo.fromUTM(p.e, p.n, p.zone, p.south); return Geo.mgrs(p.zone, lat, p.e, p.n); };
const poly = (p) => ({ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [pageCorners(p)] } });
function snapPage(zone, south, e, n, skip = -1) {            // accroche aux bords des pages voisines (< 600 m), sinon pas de 1 km
  const [w, h] = dims(), near = (v, cands) => { let best = null, d = 600; for (const c of cands) if (Math.abs(c - v) < d) { d = Math.abs(c - v); best = c; } return best; };
  const others = S.pages.filter((q, i) => i !== skip && q.zone === zone);
  const ce = near(e, others.flatMap((q) => [q.e + w, q.e - w, q.e])), cn = near(n, others.flatMap((q) => [q.n + h, q.n - h, q.n]));
  return { zone, south, e: ce ?? Math.round(e / 1000) * 1000, n: cn ?? Math.round(n / 1000) * 1000 };
}
function placeAt(ll) { const zone = Geo.zoneOf(ll.lng), [e, n] = Geo.toUTM(ll.lng, ll.lat, zone), [w, h] = dims(); return snapPage(zone, ll.lat < 0, e - w / 2, n - h / 2); }
function hitPage(ll) {
  const zone = Geo.zoneOf(ll.lng), [e, n] = Geo.toUTM(ll.lng, ll.lat, zone), [w, h] = dims();
  for (let i = S.pages.length - 1; i >= 0; i--) { const p = S.pages[i]; if (p.zone === zone && e >= p.e && e <= p.e + w && n >= p.n && n <= p.n + h) return i; }
  return -1;
}
const HIST = { u: [], r: [] }, snap = () => JSON.stringify(S.pages);
function mutate(fn) { HIST.u.push(snap()); HIST.r = []; fn(); refresh(); }
function undo() { if (!HIST.u.length) return; HIST.r.push(snap()); S.pages = JSON.parse(HIST.u.pop()); refresh(); }
function redo() { if (!HIST.r.length) return; HIST.u.push(snap()); S.pages = JSON.parse(HIST.r.pop()); refresh(); }

/* jeux de pages par échelle + orientation (comme l'original) */
const setKey = () => `${S.scale}-${S.orient}-${S.paper}`;
function switchSet(scale, orient, paper = S.paper) {
  S.sets[setKey()] = S.pages; S.scale = scale; S.orient = orient; S.paper = paper; S.pages = S.sets[setKey()] || []; HIST.u = []; HIST.r = []; S.last = -1;
  restyle(); refresh(); updateInfo();
}
const otherSet = () => { const k = Object.keys(S.sets).filter((x) => x !== setKey() && S.sets[x] && S.sets[x].length); return k.length ? k[k.length - 1] : null; };

const scaleSizes = () => { const { W, H } = frame(S.paper, S.orient); $("scale").querySelectorAll("button").forEach((b) => { const sc = +b.dataset.v, f = (v) => +(v / 1000 * sc / 1000).toFixed(1); b.querySelector("small").textContent = `${f(W)} × ${f(H)} km`; }); };
const markers = [];
function refresh() {
  const k = S.pages.length, [w, h] = dims(), [sc, or] = [S.scale, S.orient];
  $("n").textContent = k || ""; $("dimtxt").textContent = t("Each page {0} × {1} km on {2}.", +(w / 1000).toFixed(2), +(h / 1000).toFixed(2), PAPERS[S.paper]); scaleSizes();
  for (const id of ["dl", "print", "garmin", "atak"]) $(id).disabled = !k;
  $("est").textContent = k ? t(k > 1 ? "{0} pages · About {1} s to render, {2} MB." : "{0} page · About {1} s to render, {2} MB.", k, 2 + k, 8 * k) : "";
  $("undo").disabled = !HIST.u.length; $("redo").disabled = !HIST.r.length;
  $("pages").replaceChildren(...S.pages.map((p, i) => { const li = document.createElement("li");
    li.innerHTML = `<span><i>${i + 1}</i> ${pageId(p)}</span><button aria-label="${t("Remove page {0}", i + 1)}">✕</button>`;
    li.querySelector("button").onclick = () => mutate(() => S.pages.splice(i, 1)); return li; }));
  gs("pages")?.setData(FC(S.pages.map(poly)));
  gs("pageIds")?.setData(FC(S.pages.map((p, i) => ({ type: "Feature", properties: { t: pageId(p) }, geometry: { type: "Point", coordinates: pageCenter(p) } }))));
  while (markers.length > k) markers.pop().remove();
  S.pages.forEach((p, i) => { let m = markers[i]; if (!m) { const el = document.createElement("div"); el.className = "pm"; m = markers[i] = new maplibregl.Marker({ element: el }).setLngLat([0, 0]).addTo(map); }
    m.getElement().textContent = `✛ ${i + 1}`; m.setLngLat(pageCenter(p)); });
  const o = otherSet(), pill = $("pill");
  if (!k && o) { const [os, oo, op] = o.split("-"), n = S.sets[o].length;
    pill.hidden = false; pill.innerHTML = `<span></span><button class="b"></button>`;
    pill.firstChild.textContent = t("{0} {1}: click the map to pick pages", SCALES[sc], t(or));
    pill.lastChild.textContent = t(n > 1 ? "Back to your {0} pages at {1}" : "Back to your {0} page at {1}", n, SCALES[os] + (oo !== or ? " " + t(oo) : "") + (op !== S.paper ? " " + PAPERS[op] : "")); pill.lastChild.onclick = () => { switchSet(+os, oo, op); syncUI(); autoFit(); };
  } else pill.hidden = true;
  updateLattice(); showGhost(); updateFit();
}
let ghostPage = null;
function showGhost(p = ghostPage) { ghostPage = p; gs("ghost")?.setData(FC(p ? [poly(p)] : [])); }
/* le cadre d'export doit être visible en entier : bandeau « Afficher le cadre » s'il dépasse de la vue, recalage automatique au changement d'échelle */
const frameTarget = () => { try { return placeAt(map.getCenter()); } catch { return null; } };
const frameFits = (p) => { try { const cv = map.getCanvas(), pad = 14; return pageCorners(p).every((c) => { const q = map.project(c); return q.x >= pad && q.y >= pad && q.x <= cv.clientWidth - pad && q.y <= cv.clientHeight - pad; }); } catch { return true; } };
const fitFrame = (p) => { try { const b = new maplibregl.LngLatBounds(); pageCorners(p).forEach((c) => b.extend(c)); map.fitBounds(b, { padding: { top: 60, bottom: 60, left: 50, right: 50 }, maxZoom: 15, duration: 450 }); } catch { /* carte pas prête */ } };
function updateFit() {
  const el = $("fit"), p = frameTarget(); if (!el) return;
  if (!p || frameFits(p)) { el.hidden = true; return; }
  el.hidden = false; el.innerHTML = "<span></span><button class=\"b\"></button>"; el.firstChild.textContent = t("The export frame is larger than the view."); el.lastChild.textContent = t("Fit the frame"); el.lastChild.onclick = () => fitFrame(frameTarget());
}
const autoFit = () => { const p = frameTarget(); if (p && !frameFits(p)) fitFrame(p); };

/* quadrillage pointillé des pages possibles autour des pages posées */
function updateLattice() {
  const src = gs("lattice"); if (!src) return;
  if (!S.pages.length) { src.setData(FC()); return; }
  const o = S.pages[0], [w, h] = dims(), b = map.getBounds(), cs = [[b.getWest(), b.getSouth()], [b.getEast(), b.getSouth()], [b.getWest(), b.getNorth()], [b.getEast(), b.getNorth()]].map(([x, y]) => Geo.toUTM(x, y, o.zone, o.south));
  const E0 = Math.min(...cs.map((c) => c[0])), E1 = Math.max(...cs.map((c) => c[0])), N0 = Math.min(...cs.map((c) => c[1])), N1 = Math.max(...cs.map((c) => c[1])), f = [];
  if ((E1 - E0) / w > 60 || (N1 - N0) / h > 60) { src.setData(FC()); return; }
  const line = (pts) => ({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: pts.map(([e, n]) => Geo.fromUTM(e, n, o.zone, o.south)) } });
  for (let e = o.e + Math.ceil((E0 - o.e) / w) * w; e <= E1; e += w) f.push(line([[e, N0], [e, (N0 + N1) / 2], [e, N1]]));
  for (let n = o.n + Math.ceil((N0 - o.n) / h) * h; n <= N1; n += h) f.push(line([[E0, n], [(E0 + E1) / 2, n], [E1, n]]));
  src.setData(FC(f));
}
/* grille MGRS de l'aperçu */
function updateGrid() {
  const z = map.getZoom(), c = map.getCenter(), zone = Geo.zoneOf(c.lng), step = z >= 11.5 ? 1000 : z >= 8.5 ? 10000 : 0;
  if (!step || !(S.gridl || S.gridn)) GRID = { lines: FC(), labels: FC() };
  else { const b = map.getBounds(), L = Geo.gridLines(b.getWest(), b.getSouth(), b.getEast(), b.getNorth(), step, zone);
    GRID = { lines: FC(L.map((l) => ({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: l.coords } }))),
      labels: FC(L.map((l) => ({ type: "Feature", properties: { t: String(Math.round(l.v / 1000) % 100).padStart(2, "0") }, geometry: { type: "Point", coordinates: l.kind === "E" ? l.coords[7] : l.coords[1] } }))) }; }
  gs("grid")?.setData(GRID.lines); gs("gridl")?.setData(GRID.labels);
}
function addPageLayers() {
  for (const k of ["pages", "ghost", "lattice", "pageIds", "meas"]) map.addSource(k, { type: "geojson", data: FC() });
  map.addLayer({ id: "meas-case", type: "line", source: "meas", filter: ["==", "$type", "LineString"], paint: { "line-color": "#fff", "line-width": 7 } });
  map.addLayer({ id: "meas-line", type: "line", source: "meas", filter: ["==", "$type", "LineString"], paint: { "line-color": "#111", "line-width": 3, "line-dasharray": [2, 1.5] } });
  map.addLayer({ id: "meas-pt", type: "circle", source: "meas", filter: ["==", "$type", "Point"], paint: { "circle-radius": 6, "circle-color": "#fff", "circle-stroke-color": "#111", "circle-stroke-width": 3 } });
  map.addLayer({ id: "lat-line", type: "line", source: "lattice", paint: { "line-color": "#46b4e6", "line-width": 1, "line-dasharray": [3, 3], "line-opacity": 0.9 } });
  map.addLayer({ id: "pg-fill", type: "fill", source: "pages", paint: { "fill-color": "#1f9bd6", "fill-opacity": 0.07 } });
  map.addLayer({ id: "pg-case", type: "line", source: "pages", paint: { "line-color": "#ffffff", "line-width": 9, "line-opacity": 0.85 } });
  map.addLayer({ id: "pg-line", type: "line", source: "pages", paint: { "line-color": "#0a5c93", "line-width": 5.5 } });
  map.addLayer({ id: "pg-id", type: "symbol", source: "pageIds", layout: { "text-field": ["get", "t"], "text-font": ["Noto Sans Bold"], "text-size": 12, "text-offset": [0, -1.5], "text-allow-overlap": true },
    paint: { "text-color": "#06456d", "text-halo-color": "#8fd8ff", "text-halo-width": 3 } });
  map.addLayer({ id: "gh-fill", type: "fill", source: "ghost", paint: { "fill-color": "#000", "fill-opacity": 0.04 } });
  map.addLayer({ id: "gh-line", type: "line", source: "ghost", paint: { "line-color": "#111", "line-width": 4, "line-dasharray": [2.5, 1.5] } });
  updateGrid(); refresh();
}

/* ---------- carte d'aperçu ---------- */
const map = new maplibregl.Map({ container: "map", style: { version: 8, sources: {}, layers: [] }, center: [1.72, 44.14], zoom: 11, maxPitch: 70 }); useIcons(map);
map.addControl(new maplibregl.NavigationControl({ showCompass: true }), "bottom-right");
map.addControl(new maplibregl.ScaleControl(), "bottom-left");
const set3D = (on) => { S.three = on; $("d2").classList.toggle("on", !on); $("d3").classList.toggle("on", on);
  try { if (map.getLayer("building-3d")) { map.setLayoutProperty("building-3d", "visibility", on && S.bld ? "visible" : "none"); map.setLayoutProperty("building", "visibility", on || !S.bld ? "none" : "visible"); } } catch { /* style pas prêt */ }
  if (gs("dem")) map.setTerrain(on ? { source: "dem", exaggeration: 1.4 } : null); map.easeTo({ pitch: on ? 60 : 0 }); };
/* filet de sécurité : si les couches de pages manquent après un chargement de style, on les recrée */
const ensurePageLayers = () => { try { if (map.getStyle() && map.getStyle().layers.length && !map.getSource("pages")) { addPageLayers(); if (S.three) set3D(true); } } catch { /* style pas prêt */ } };
map.on("styledata", ensurePageLayers); map.on("idle", ensurePageLayers);
async function applyStyle() {                                // diff:false : « style.load » est alors toujours émis, donc les couches de pages (cadre, quadrillage, ghost) sont toujours recréées
  const st = await buildStyle(S, INFRA, true); map.once("style.load", () => { if (!map.getSource("pages")) addPageLayers(); refresh(); if (S.three) set3D(true); }); map.setStyle(st, { diff: false }); }
map.on("load", async () => { await applyStyle(); showGhost(placeAt(map.getCenter())); updateInfo(); map.fire("moveend"); });
let tm; const restyle = () => { clearTimeout(tm); tm = setTimeout(applyStyle, 250); };
$("d2").onclick = () => set3D(false); $("d3").onclick = () => set3D(true);

const declination = (lat, lon) => { try { return geomag.model(new Date()).point([lat, lon]).decl; } catch { return null; } };
const declRate = (lat, lon) => { try { return geomag.model(new Date(Date.now() + 365.25 * 864e5)).point([lat, lon]).decl - geomag.model(new Date()).point([lat, lon]).decl; } catch { return null; } };
function updateInfo() {
  const c = map.getCenter(), z = Geo.zoneOf(c.lng), g = Geo.convergence(c.lng, c.lat, z), d = declination(c.lat, c.lng), f = (v) => `${Math.abs(v).toFixed(1)}° ${v < 0 ? "W" : "E"}`;
  $("gm").textContent = t("GN: {0}\nMN: {1}", f(g), d == null ? "—" : f(d)) + "\n" + t("Map: Z{0}", map.getZoom().toFixed(0));
  const iv = S.cont === "off" ? 0 : contInterval(S), unit = S.units === "imperial" ? "FT" : "M";
  $("badge").hidden = !iv; $("badge").textContent = map.getZoom() < 12 ? t("ZOOM IN FOR CONTOURS") : t("CONTOURS {0} {1} · ZOOM IN FOR PRINT DENSITY", iv, unit);
}
const needInfra = () => S.power || S.pipe || needTac(S);
let tInf; map.on("moveend", () => { updateInfo(); updateGrid(); updateLattice(); updateFit(); clearTimeout(tInf);
  if (needInfra() && map.getZoom() >= 10) tInf = setTimeout(async () => { const b = map.getBounds();
    INFRA = await fetchInfra([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]); for (const k of ["power", "pipe", "tac", "tacArea"]) gs(k)?.setData(INFRA[k]); }, 500); });
map.on("move", () => { if (!MEAS.on && !mouseIn && !drag && !sel) showGhost(placeAt(map.getCenter())); });

/* souris : cadre sombre de survol, clic, déplacement, sélection Maj + glisser */
let mouseIn = false, down = null, drag = null, sel = null;
const geoPoly = (a, b) => ({ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [[[a.lng, a.lat], [b.lng, a.lat], [b.lng, b.lat], [a.lng, b.lat], [a.lng, a.lat]]] } });
map.getCanvas().addEventListener("mouseenter", () => (mouseIn = true));
map.getCanvas().addEventListener("mouseleave", () => { mouseIn = false; if (!MEAS.on) showGhost(placeAt(map.getCenter())); });
map.on("mousedown", (e) => {
  if (MEAS.on) { down = { pt: e.point, meas: true }; return; }
  down = { pt: e.point, hit: hitPage(e.lngLat), before: snap() };
  if (e.originalEvent.shiftKey) { map.dragPan.disable(); sel = { a: e.lngLat, b: e.lngLat }; }
  else if (down.hit >= 0) { map.dragPan.disable(); const p = S.pages[down.hit], [e0, n0] = Geo.toUTM(e.lngLat.lng, e.lngLat.lat, p.zone); drag = { i: down.hit, orig: { ...p }, e0, n0, moved: false }; }
});
map.on("mousemove", (e) => {
  mouseIn = true; if (MEAS.on) return;
  if (sel) { sel.b = e.lngLat; gs("ghost")?.setData(FC([geoPoly(sel.a, sel.b)])); }
  else if (drag) { if (Math.hypot(e.point.x - down.pt.x, e.point.y - down.pt.y) > 4) drag.moved = true;
    if (drag.moved) { const [e1, n1] = Geo.toUTM(e.lngLat.lng, e.lngLat.lat, drag.orig.zone);
      S.pages[drag.i] = snapPage(drag.orig.zone, drag.orig.south, drag.orig.e + e1 - drag.e0, drag.orig.n + n1 - drag.n0, drag.i); refresh(); } }
  else showGhost(placeAt(e.lngLat));
});
map.on("mouseup", (e) => {
  if (MEAS.on) { if (down && Math.hypot(e.point.x - down.pt.x, e.point.y - down.pt.y) <= 4) { MEAS.pts.push([e.lngLat.lng, e.lngLat.lat]); measRender(); } down = null; return; }
  map.dragPan.enable();
  if (sel) { const a = sel.a, b = sel.b; sel = null; const zone = Geo.zoneOf(a.lng), [w, h] = dims();
    const [ea, na] = Geo.toUTM(a.lng, a.lat, zone), [eb, nb] = Geo.toUTM(b.lng, b.lat, zone), add = [], ref = S.pages[0] && S.pages[0].zone === zone ? S.pages[0] : null;
    const e0 = ref ? ref.e + Math.floor((Math.min(ea, eb) - ref.e) / w) * w : Math.floor(Math.min(ea, eb) / 1000) * 1000;      // sur le quadrillage des pages déjà posées
    const n0 = ref ? ref.n + Math.floor((Math.min(na, nb) - ref.n) / h) * h : Math.floor(Math.min(na, nb) / 1000) * 1000;
    for (let n = n0; n < Math.max(na, nb); n += h) for (let x = e0; x < Math.max(ea, eb); x += w)
      if (!S.pages.some((q) => q.zone === zone && q.e === x && q.n === n)) add.push({ zone, south: a.lat < 0, e: x, n });
    if (add.length > 60) $("msg").textContent = t("Area too large (60 pages max)."); else if (add.length) { HIST.u.push(down.before); HIST.r = []; S.pages.push(...add); S.last = S.pages.length - 1; }
    refresh(); down = null; return; }
  if (drag) { const d = drag; drag = null; if (d.moved) { HIST.u.push(down.before); HIST.r = []; S.last = d.i; refresh(); down = null; return; } }
  if (down && Math.hypot(e.point.x - down.pt.x, e.point.y - down.pt.y) <= 4)
    mutate(() => { if (down.hit >= 0) S.pages.splice(down.hit, 1); else { S.pages.push(placeAt(e.lngLat)); S.last = S.pages.length - 1; } });
  down = null;
});
document.addEventListener("keydown", (e) => {
  if (/INPUT|TEXTAREA/.test(document.activeElement.tagName) || S.last < 0 || !S.pages[S.last]) return;
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (d) { e.preventDefault(); mutate(() => { S.pages[S.last].e += d[0] * 1000; S.pages[S.last].n += d[1] * 1000; }); }
});

/* ---------- contrôles ---------- */
const syncUI = () => {
  document.querySelectorAll("[data-k]").forEach((el) => el.querySelectorAll("button").forEach((b) => b.classList.toggle("on", String(S[el.dataset.k]) === b.dataset.v)));
  $("scale").querySelectorAll("button").forEach((b) => b.classList.toggle("on", +b.dataset.v === S.scale)); $("orient").querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === S.orient));
  document.querySelectorAll("[data-c]").forEach((el) => (el.checked = !!S[el.dataset.c]));
  document.querySelectorAll("[data-x]").forEach((el) => (el.checked = !!S[el.dataset.x]));
  $("paper").querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === S.paper));
  $("slang").querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === (S.slang || I18N.get())));
};
$("scale").onclick = (ev) => { const b = ev.target.closest("button"); if (b && +b.dataset.v !== S.scale) { switchSet(+b.dataset.v, S.orient); syncUI(); autoFit(); } };
$("paper").onclick = (ev) => { const b = ev.target.closest("button"); if (b && b.dataset.v !== S.paper) { switchSet(S.scale, S.orient, b.dataset.v); syncUI(); autoFit(); } };
$("slang").onclick = (ev) => { const b = ev.target.closest("button"); if (b) { S.slang = b.dataset.v; syncUI(); } };
document.querySelectorAll("[data-x]").forEach((el) => (el.onchange = () => (S[el.dataset.x] = el.checked)));
$("orient").onclick = (ev) => { const b = ev.target.closest("button"); if (b && b.dataset.v !== S.orient) { switchSet(S.scale, b.dataset.v); syncUI(); autoFit(); } };
document.querySelectorAll("[data-k]").forEach((el) => el.addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (!b) return;
  S[el.dataset.k] = b.dataset.v; syncUI(); if (el.dataset.k !== "sec" && el.dataset.k !== "qual") restyle(); updateInfo(); }));
/* interrupteurs de couches (générés depuis StyleOpts.LAYERS) */
const sw = (k, label, ok = true) => { const l = document.createElement("label"); l.className = "sw" + (ok ? "" : " na"); if (!ok) l.title = t("Not available: no usable open data");
  l.innerHTML = `<span></span><input type="checkbox" data-c="${k}" ${ok ? "" : "disabled"}><i></i>`; l.firstChild.textContent = t(label); return l; };
function buildSwitches() {
  $("mainsw").replaceChildren(sw("trees", "Tree cover"), sw("flood", "Flood zones (FEMA, USA)"), sw("power", "Power lines"), sw("pipe", "Pipelines"), sw("bld", "Buildings"), sw("marine", "Marine chart"));
  $("more").replaceChildren(); for (const [g, items] of SO.LAYERS) { const h = document.createElement("h3"); h.textContent = t(g); $("more").append(h); items.forEach(([k, label, ok]) => $("more").append(sw(k, label, !!ok))); }
  document.querySelectorAll("[data-c]").forEach((el) => { el.checked = !!S[el.dataset.c]; el.onchange = () => { S[el.dataset.c] = el.checked; restyle(); if (needInfra() && el.checked) map.fire("moveend"); }; });
}
I18N.apply(); buildSwitches();
$("lang").onchange = (e) => { I18N.set(e.target.value); I18N.apply(); buildSwitches(); syncUI(); scaleSizes(); $("msg").textContent = ""; refresh(); updateInfo(); updateFit(); };
$("tabs").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; S.tab = b.dataset.tab;
  document.querySelector("aside").dataset.tab = S.tab; $("tabs").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); };
$("clear").onclick = () => mutate(() => (S.pages = [])); $("undo").onclick = undo; $("redo").onclick = redo;
$("zoomp").onclick = () => { if (!S.pages.length) return; const b = new maplibregl.LngLatBounds(); S.pages.forEach((p) => pageCorners(p).forEach((c) => b.extend(c))); map.fitBounds(b, { padding: 60 }); };

/* recherche : ville, code postal, MGRS ou lat, lon */
let PLACE = "";                                                               // dernier lieu cherché (sert de nom par défaut aux favoris)
async function goTo(q) {
  q = q.trim(); if (!q) return; PLACE = q.slice(0, 80);
  const ll = q.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/), mg = Geo.parseMGRS(q);
  if (ll && Math.abs(+ll[1]) <= 90) { map.flyTo({ center: [+ll[2], +ll[1]], zoom: 13 }); return noteHist("search", q, [+ll[2], +ll[1]], 13); }
  if (mg) { map.flyTo({ center: mg, zoom: 13 }); return noteHist("search", q, mg, 13); }
  try { const r = await (await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + encodeURIComponent(q))).json();
    if (r[0]) { map.flyTo({ center: [+r[0].lon, +r[0].lat], zoom: 12 }); noteHist("search", q, [+r[0].lon, +r[0].lat], 12); } else $("msg").textContent = t("Place not found."); } catch { $("msg").textContent = t("Search unavailable."); }
}
$("sf").onsubmit = (e) => { e.preventDefault(); goTo($("q").value); };
$("loc").onclick = () => navigator.geolocation?.getCurrentPosition((p) => map.flyTo({ center: [p.coords.longitude, p.coords.latitude], zoom: 13 }), () => ($("msg").textContent = t("Location unavailable.")));

/* ---------- partage par URL (réglages + pages du jeu courant) ---------- */
const OPT = ["scale", "orient", "paper", "units", "labels", "ink", "hill", "cont", "sec"];
const shareState = (pages) => "#s=" + btoa(JSON.stringify({ ...Object.fromEntries(OPT.map((k) => [k, S[k]])), x: Object.keys(DEF).filter((k) => S[k] !== DEF[k]), p: pages.map((p) => [p.zone, +p.south, p.e, p.n]) }));
$("share").onclick = async () => { const url = location.origin + location.pathname + shareState(S.pages);
  try { await navigator.clipboard.writeText(url); $("msg").textContent = t("Link copied to the clipboard."); } catch { prompt(t("Copy this link:"), url); } };
function applyShare(h) {                              // applique un lien de partage « #s=… » (réglages + pages) ; faux si le lien est invalide
  const m = String(h || "").match(/^#s=([^&]+)/); if (!m) return false;
  try { const st = JSON.parse(atob(m[1])); OPT.forEach((k) => st[k] !== undefined && (S[k] = st[k])); Object.keys(DEF).forEach((k) => (S[k] = DEF[k])); (st.x || []).forEach((k) => (S[k] = !DEF[k]));
    S.pages = (st.p || []).map(([zone, s, e, n]) => ({ zone, south: !!s, e, n })); return true;
  } catch { return false; }
}
function loadHash() {
  const v = location.hash.match(/[#&]v=(-?[\d.]+),(-?[\d.]+),([\d.]+)/), ok = applyShare(location.hash);        // « &v=lon,lat,zoom » : vue enregistrée dans un favori ou l'historique du compte
  if (ok) syncUI();
  if (v && Math.abs(+v[1]) <= 180 && Math.abs(+v[2]) <= 90) map.once("load", () => map.jumpTo({ center: [+v[1], +v[2]], zoom: Math.min(22, +v[3]) })); else if (ok && S.pages.length) map.once("load", () => $("zoomp").click());
}

/* ---------- compte : favoris, historique, réglages par défaut (window.TMW, voir site/account.js) ---------- */
const MAPPREF = { map_units: "units", map_paper: "paper", map_orient: "orient", map_scale: "scale", map_labels: "labels", map_ink: "ink", map_hill: "hill", map_cont: "cont" };
function prefDefaults() {                             // réglages de carte choisis dans le compte (copie locale lue sans attendre le réseau) ; un lien de partage prime
  if (/^#s=/.test(location.hash)) return; let P = {}; try { P = JSON.parse(localStorage.getItem("tmw_prefs") || "{}") || {}; } catch { /* ignoré */ }
  for (const [pk, sk] of Object.entries(MAPPREF)) if (P[pk]) S[sk] = P[pk];
}
const centre = () => { const c = map.getCenter(); return [+c.lng.toFixed(4), +c.lat.toFixed(4)]; };
const coordLabel = () => { const c = centre(); return c[1].toFixed(3) + ", " + c[0].toFixed(3); };
function noteHist(k, label, c, z) {
  if (!window.TMW) return; const ctr = c || centre();
  TMW.add("map-hist", { k, label: label || PLACE || coordLabel(), h: k === "search" ? "" : shareState(S.pages), c: ctr, z: z || +map.getZoom().toFixed(1), pages: S.pages.length }).then(renderMine).catch(() => {});
}
function openItem(it) {
  if (it.h && applyShare(it.h)) { syncUI(); refresh(); }
  if (it.c) map.flyTo({ center: it.c, zoom: it.z || 12 }); else if (S.pages.length) $("zoomp").click();
  if (it.h) { $("msg").textContent = ""; }
}
async function renderMine() {
  if (!window.TMW) return;
  let f = [], h = []; try { [f, h] = await Promise.all([TMW.list("map-fav"), TMW.list("map-hist")]); } catch { /* hors ligne */ }
  const KL = { search: "Search", pdf: "PDF", print: "Printed", garmin: "Garmin", atak: "ATAK" };
  const fill = (ul, arr, fav) => { ul.replaceChildren(); if (!arr.length) { const li = document.createElement("li"); li.className = "none"; li.textContent = t(fav ? "No favorites yet." : "No history yet."); ul.append(li); return; }
    arr.slice(0, fav ? 200 : 25).forEach((it) => { const li = document.createElement("li"), b = document.createElement("button"), lab = document.createElement("span"), meta = document.createElement("small");
      b.type = "button"; b.className = "lab"; lab.textContent = it.label; meta.textContent = [fav ? "" : t(KL[it.k] || "Search"), new Date(it.ts).toLocaleDateString(I18N.get()), it.pages ? t(it.pages > 1 ? "{0} pages" : "{0} page", it.pages) : ""].filter(Boolean).join(" · "); b.append(lab, meta); b.onclick = () => openItem(it); li.append(b);
      const x = document.createElement("button"); x.type = "button"; x.className = "x"; x.textContent = "×"; x.title = x.ariaLabel = t("Remove"); x.onclick = async () => { try { await TMW.remove(fav ? "map-fav" : "map-hist", it.id); } catch { /* ignoré */ } renderMine(); }; li.append(x); ul.append(li); }); };
  fill($("favs"), f, true); fill($("hist"), h, false);
  $("favdef").hidden = !TMW.user; const fin = $("favin"); fin.hidden = !!TMW.user; fin.replaceChildren();
  if (!TMW.user) { fin.append(t("Sign in to keep your favorites and history on all your devices; for now they stay in this browser."), " "); const a = document.createElement("a"); a.href = "../account/"; a.textContent = t("Sign in"); fin.append(a); }
}
$("favadd").onclick = async () => {
  if (!window.TMW) return; const label = $("favname").value.trim() || PLACE || coordLabel();
  try { await TMW.add("map-fav", { label, h: shareState(S.pages), c: centre(), z: +map.getZoom().toFixed(1), pages: S.pages.length }); $("favname").value = ""; $("favmsg").textContent = t("Saved to your favorites."); $("favbox").open = true; }
  catch (e) { $("favmsg").textContent = t("Could not save: {0}", e.message); } renderMine();
};
$("histclr").onclick = async () => { try { await TMW.clear("map-hist"); } catch { /* ignoré */ } renderMine(); };
$("favdef").onclick = async () => { try { await TMW.setPrefs(Object.fromEntries(Object.entries(MAPPREF).map(([pk, sk]) => [pk, S[sk]]))); $("favmsg").textContent = t("Defaults saved to your account."); } catch (e) { $("favmsg").textContent = t("Could not save: {0}", e.message); } };
$("lang").addEventListener("change", () => renderMine());
if (window.TMW) { TMW.on((w) => { if (w === "session") renderMine(); }); renderMine(); }

/* ---------- rendu ---------- */
const QUAL = { draft: { pr: 200 / 96, q: 0.82 }, std: { pr: 300 / 96, q: 0.92 }, high: { pr: 300 / 96, q: 0.97 } };
/* encres : N&B, éco (peu d'encre : couleurs allégées, sans ombrage) et nuit (rouge sur noir, pour lampe rouge) */
function inkPass(out, ctx) {                       // nuit : fond anthracite, traits gris clair, symboles blancs. Le fond de la carte (teinte dominante) devient anthracite ; plus un élément est foncé, plus il ressort
  if (S.ink !== "night") return;
  const d = ctx.getImageData(0, 0, out.width, out.height), px32 = new Uint32Array(d.data.buffer), n = px32.length, hist = new Uint32Array(256);
  const gray = (c) => ((c & 255) * 77 + ((c >> 8) & 255) * 150 + ((c >> 16) & 255) * 29) >> 8;
  for (let i = 0; i < n; i += 13) hist[gray(px32[i])]++;
  let bg = 255, best = -1; for (let g = 255; g >= 96; g--) { const c = hist[g] + (hist[g - 1] || 0) + (hist[g + 1] || 0); if (c > best) { best = c; bg = g; } }        // niveau de gris du fond
  const lut = new Uint32Array(256); for (let g = 0; g < 256; g++) { const k = Math.min(1, Math.max(0, ((bg - g) / bg - 0.06) / 0.94)), v = Math.round(40 + 215 * Math.pow(k, 0.62)); lut[g] = (255 << 24) | (Math.min(255, v + 2) << 16) | (v << 8) | v; }
  for (let i = 0; i < n; i++) px32[i] = lut[gray(px32[i])];
  ctx.putImageData(d, 0, 0);
}
/* attend que la carte ait fini de charger (tuiles, relief, courbes) : sonde courte, plafond de sécurité */
async function settle(m, cap = 30000) {
  await Promise.race([new Promise((r) => m.once("render", r)), sleep(2000)]);
  const t0 = Date.now(); await sleep(60); while (!(m.loaded() && !m.isMoving()) && Date.now() - t0 < cap) await sleep(80);
  m.triggerRepaint(); await Promise.race([new Promise((r) => m.once("idle", r)), sleep(3000)]);
}
function capture(m, jq) {
  const c = m.getCanvas(), out = document.createElement("canvas"); out.width = c.width; out.height = c.height;
  const ctx = out.getContext("2d"); ctx.filter = S.ink === "bw" ? "grayscale(1)" : S.ink === "eco" ? "saturate(.5) brightness(1.1) contrast(.92)" : "none"; ctx.drawImage(c, 0, 0); inkPass(out, ctx);
  return out.toDataURL("image/jpeg", jq);
}
const zoomFor = (lat, pxW, groundW) => Math.log2(40075016.686 * Math.cos(lat * Math.PI / 180) * pxW / (512 * groundW));
const inUS = (lon, lat) => (lat > 17 && lat < 72 && lon > -180 && lon < -64) || (lat > 12 && lat < 21 && lon > 143 && lon < 147);       // FEMA ne couvre que les États-Unis : ailleurs la couche n'attend pas pour rien
/* un moteur de rendu hors écran, réutilisé pour toutes les pages (style, polices, icônes et tuiles voisines restent en mémoire) */
async function makeRenderer(pxW, pxH, pr, center, infra, flood) {
  await Promise.race([ICONS_READY, sleep(4000)]);
  const el = document.createElement("div"); el.style.cssText = `position:fixed;left:-30000px;top:0;width:${pxW}px;height:${pxH}px`; document.body.append(el);
  try {
    const m = new maplibregl.Map({ container: el, style: await buildStyle({ ...S, flood }, infra, false), center, zoom: 12, interactive: false, attributionControl: false, preserveDrawingBuffer: true, pixelRatio: pr, fadeDuration: 0 }); useIcons(m);
    await Promise.race([new Promise((r) => m.once("load", r)), sleep(30000)]);
    return { render: async (c, bearing, groundW, inf, jq) => { m.jumpTo({ center: c, zoom: zoomFor(c[1], pxW, groundW), bearing });
        for (const k of ["power", "pipe", "tac", "tacArea"]) { const src = m.getSource(k); if (src) src.setData(inf[k]); }
        const t0 = performance.now(); await settle(m); const t1 = performance.now(), img = capture(m, jq); console.info(`[tactx] chargement ${Math.round(t1 - t0)} ms, capture ${Math.round(performance.now() - t1)} ms`); return img; },
      dispose: () => { try { m.remove(); } catch { /* déjà détruite */ } el.remove(); } };
  } catch (e) { el.remove(); throw e; }
}
async function renderMapPx(center, bearing, pxW, pxH, groundW, pr, infra, jq = 0.92) {           // un rendu isolé (KMZ)
  const R = await makeRenderer(pxW, pxH, pr, center, infra, S.flood && inUS(center[0], center[1]));
  try { return await R.render(center, bearing, groundW, infra, jq); } finally { R.dispose(); }
}
const bboxOf = (p) => { const c = pageCorners(p); return [Math.min(...c.map((x) => x[0])), Math.min(...c.map((x) => x[1])), Math.max(...c.map((x) => x[0])), Math.max(...c.map((x) => x[1]))]; };
const DIRS = { en: ["N", "NE", "E", "SE", "S", "SW", "W", "NW"], fr: ["N", "NE", "E", "SE", "S", "SO", "O", "NO"] };
const bearingTxt = (la1, lo1, la2, lo2, L = "en") => { const r = Math.PI / 180, y = Math.sin((lo2 - lo1) * r) * Math.cos(la2 * r), x = Math.cos(la1 * r) * Math.sin(la2 * r) - Math.sin(la1 * r) * Math.cos(la2 * r) * Math.cos((lo2 - lo1) * r);
  return DIRS[L][Math.round((((Math.atan2(y, x) / r) + 360) % 360) / 45) % 8]; };
const distKm = (la1, lo1, la2, lo2) => Geo.bearingDist(lo1, la1, lo2, la2).m / 1000;
async function placeName(lat, lon, L = "en") {                              // « 14 KM NE OF LOBELVILLE, TN » / « À 14 KM AU NE DE … »
  try { const r = await (await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=10&accept-language=${L}&lat=${lat}&lon=${lon}`)).json(), a = r.address || {};
    const nm = (a.village || a.town || a.city || a.municipality || a.hamlet || a.county || "").toUpperCase(); if (!nm) return "";
    const reg = (a["ISO3166-2-lvl4"] || "").split("-")[1] || "", d = distKm(lat, lon, +r.lat, +r.lon), tail = reg ? ", " + reg : "", dir = bearingTxt(+r.lat, +r.lon, lat, lon, L);
    return d < 3 ? (L === "fr" ? `PRÈS DE ${nm}` : `NEAR ${nm}`) : L === "fr" ? `À ${Math.round(d)} KM AU ${dir} DE ${nm}${tail}` : `${Math.round(d)} KM ${dir} OF ${nm}${tail}`; } catch { return ""; }
}
const getInfra = async (p) => (needInfra() ? await fetchInfra(bboxOf(p)) : INFRA);
const sortedPages = () => [...S.pages].sort((a, b) => b.n - a.n || a.e - b.e);        // du nord au sud, d'ouest en est
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const retrying = async (fn, n = 3) => { for (let i = 1; ; i++) { try { return await fn(); } catch (e) { if (i >= n || e.cancelled) throw e; await sleep(1200 * i); } } };
/* pages déjà rendues, gardées en mémoire : en cas d'échec, « Réessayer » reprend où ça s'est arrêté */
const RCACHE = new Map(); let GPXV = 0;
const cacheKey = (p) => JSON.stringify([p.zone, p.e, p.n, S.scale, S.orient, S.paper, S.ink, S.hill, S.cont, S.units, S.labels, S.qual, S.three && 0, Object.keys(DEF).map((k) => S[k]), GPXV]);
const ABORT = { v: false }, cancelled = () => { const e = new Error(t("Cancelled")); e.cancelled = true; return e; };
const setProg = (txt, i, n) => { $("msg").textContent = txt; if (n) $("pfill").style.width = Math.round(100 * i / n) + "%"; };
async function buildPDF(progress = setProg) {
  const JsPDF = window.jspdf && window.jspdf.jsPDF;
  if (!JsPDF) throw new Error(t("jsPDF not found (vendor/jspdf.umd.min.js not loaded)"));
  const L = S.slang || I18N.get(), tl = (x, ...a) => I18N.tl(L, x, ...a), fmt = S.paper, { W, H } = frame(S.paper, S.orient), [w, h] = dims(), pages = sortedPages(), qual = QUAL[S.qual] || QUAL.std;
  const pdf = new JsPDF({ unit: "mm", format: fmt, orientation: S.orient }); let first = true;
  const newPage = (orient = S.orient) => { if (first) first = false; else pdf.addPage(fmt, orient); };
  const all = location.origin + location.pathname + shareState(pages), names = [["trees", "Tree cover"], ["flood", "Flood zones"], ["power", "Power lines"], ["pipe", "Pipelines"], ["bld", "Buildings"], ...SO.LAYERS.flatMap(([, it]) => it.filter((x) => x[2]).map((x) => [x[0], x[1]]))],
    off = names.filter(([k]) => S[k] === false).map(([, n]) => tl(n)), layers = off.length ? tl("Layers off: {0}.", off.join(", ")) : tl("All layers shown.") + (S.marine ? " " + tl("Marine chart on.") : "");
  const date = new Date().toISOString().slice(0, 10), host = location.host;
  if (S.xover && pages.length > 1) { newPage(); Sheets.overview(pdf, { lang: L, items: pages.map((p) => ({ id: pageId(p), e: p.e, n: p.n })), w, h, scale: S.scale, date, host, sheetNo: 1, sheetTotal: pages.length }); }
  // préparation en parallèle : obstacles/lignes (Overpass) et noms de lieux (Nominatim, 1 requête/s) pour toutes les pages, pendant que les cartes se rendent
  const geo = pages.map((p) => { const [clon, clat] = Geo.fromUTM(p.e + w / 2, p.n + h / 2, p.zone, p.south); return { p, clon, clat, gamma: Geo.convergence(clon, clat, p.zone), key: cacheKey(p) + L }; });
  const lim = (() => { let busy = 0; const q = []; const pump = () => { while (busy < 2 && q.length) { busy++; const [fn, res] = q.shift(); fn().then(res, res).finally(() => { busy--; pump(); }); } }; return (fn) => new Promise((res) => { q.push([fn, res]); pump(); }); })();
  const infraP = geo.map((g) => lim(() => getInfra(g.p)));
  const nameP = []; { let chain = Promise.resolve(); geo.forEach((g, i) => { nameP[i] = chain = chain.then(async () => { if (RCACHE.has(g.key)) return RCACHE.get(g.key).near; const v = await placeName(g.clat, g.clon, L); await sleep(1000); return v; }); }); }
  const flood = S.flood && geo.some((g) => inUS(g.clon, g.clat)), pxW = Math.round(W / 25.4 * 96), pxH = Math.round(H / 25.4 * 96);
  const slots = geo.map(() => { const o = {}; o.pr = new Promise((a, b) => { o.res = a; o.rej = b; }); o.pr.catch(() => {}); return o; });
  let next = 0, failed = null;
  const worker = async () => { let R = null;
    try { while (!failed && !ABORT.v) { const i = next++; if (i >= geo.length) break; const g = geo[i]; let hit = RCACHE.get(g.key);
        if (!hit) { const inf = await infraP[i]; hit = { img: await retrying(async () => { try { R ||= await makeRenderer(pxW, pxH, qual.pr, [g.clon, g.clat], inf, flood); return await R.render([g.clon, g.clat], g.gamma, w, inf, qual.q); } catch (e) { if (R) R.dispose(); R = null; throw e; } }) };
          if (RCACHE.size >= 12) RCACHE.delete(RCACHE.keys().next().value); RCACHE.set(g.key, hit); }
        slots[i].res(hit); progress(t("Rendering page {0} of {1}…", Math.min(i + 2, geo.length), geo.length), i + 1, geo.length); } }
    catch (e) { failed = e; slots.forEach((o) => o.rej(e)); }
    finally { if (R) R.dispose(); if (ABORT.v) slots.forEach((o) => o.rej(cancelled())); } };
  const workers = Promise.all(Array.from({ length: Math.min(2, geo.length) }, worker));
  for (let i = 0; i < geo.length; i++) {
    const g = geo[i], hit = await slots[i].pr; if (ABORT.v) throw cancelled(); hit.near = hit.near ?? await nameP[i];
    newPage();
    const iv = contInterval(S), { p, clon, clat, gamma } = g;
    PDFLayout.draw(pdf, { p, scale: S.scale, orient: S.orient, paper: S.paper, lang: L, sec: S.sec, img: hit.img, id: pageId(p), near: hit.near, gamma, decl: declination(clat, clon), declRate: declRate(clat, clon),
      contLabel: iv ? `${iv} ${S.units === "imperial" ? "ft" : "m"}` : "", clat, clon, date, host, gridLines: S.gridl, gridNums: S.gridn,
      qr: all.length <= 1100 ? all : location.origin + location.pathname + shareState([p]), layers, sheet: pages.length > 1 ? `${i + 1} / ${pages.length}` : "" });
  }
  await workers;
  if (S.xwpt && S.gpx) { const rows = wptRows(pages, w, h, tl); if (rows.length) { newPage("portrait"); Sheets.waypoints(pdf, { lang: L, rows, date, host, newPage: () => newPage("portrait") }); } }
  if (S.xtools) { newPage("portrait"); Sheets.tools(pdf, { lang: L, scale: S.scale, date, host }); }
  progress(t("PDF ready."), 1, 1);
  return pdf;
}
/* liste des points de passage importés, avec MGRS au mètre et numéro de page */
function wptRows(pages, w, h, tl = t) {
  return Track.waypoints(S.gpx, tl("START"), tl("END")).map((r) => { const zone = Geo.zoneOf(r.ll[0]), [e, n] = Geo.toUTM(r.ll[0], r.ll[1], zone), idx = pages.findIndex((p) => p.zone === zone && e >= p.e && e <= p.e + w && n >= p.n && n <= p.n + h);
    return { name: r.name, mgrs: Geo.mgrsFull(zone, r.ll[1], e, n), lat: r.ll[1], lon: r.ll[0], page: idx + 1 }; });
}
/* exécution d'une action longue : barre de progression, Annuler, Réessayer (les pages déjà rendues sont gardées) */
let LASTRUN = null;
async function run(btn, fn, long = false) {
  btn.disabled = true; ABORT.v = false; LASTRUN = [btn, fn, long]; $("retry").hidden = true; if (long) { $("prog").hidden = false; $("pfill").style.width = "0%"; }
  try { await fn(); if (["dl", "print", "garmin", "atak"].includes(btn.id)) noteHist(btn.id === "dl" ? "pdf" : btn.id); if (long) setTimeout(() => ($("prog").hidden = true), 1200); }
  catch (e) { console.error(e); $("msg").textContent = e.cancelled ? t("Cancelled") : t("Render failed: {0}", e.message); if (long && !e.cancelled) { $("prog").hidden = false; $("retry").hidden = false; } }
  btn.disabled = ["dl", "print", "garmin", "atak"].includes(btn.id) ? !S.pages.length : false;
}
$("cancel").onclick = () => { ABORT.v = true; $("prog").hidden = true; };
$("retry").onclick = () => { if (LASTRUN) run(...LASTRUN); };
const saveBlob = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
$("dl").onclick = () => run($("dl"), async () => { const pdf = await buildPDF(); pdf.save(`tactx-${pageId(sortedPages()[0]).replace(/ /g, "-")}.pdf`); $("msg").textContent = t("PDF ready."); }, true);
$("print").onclick = () => run($("print"), async () => { const pdf = await buildPDF(); pdf.autoPrint();
  const f = document.createElement("iframe"); f.style.cssText = "position:fixed;width:0;height:0;border:0"; f.src = pdf.output("bloburl"); document.body.append(f); f.onload = () => f.contentWindow.print(); $("msg").textContent = t("Print dialog opened (print at Actual size / 100 %)."); }, true);

/* ---------- export KMZ (Garmin Custom Maps / ATAK) ---------- */
async function exportKmz(kind, btn) {
  await run(btn, async () => {
    const cfg = kind === "garmin" ? { px: 1024 } : { px: 2048 }, zip = new JSZip(), kml = [], k = kind === "garmin" ? Math.max(1, Math.min(3, Math.floor(Math.sqrt(100 / S.pages.length)))) : 1;
    if (kind === "garmin" && S.pages.length * k * k > 100) throw new Error("Garmin: 100 tiles maximum, remove some pages.");
    let tn = 0;
    for (const p of S.pages) { const [w0, s0, e0, n0] = bboxOf(p), infra = await getInfra(p);
      for (let ty = 0; ty < k; ty++) for (let tx = 0; tx < k; tx++) { setProg(t("Tile {0} of {1}…", ++tn, S.pages.length * k * k), tn - 1, S.pages.length * k * k); if (ABORT.v) throw cancelled();
        const w = w0 + (e0 - w0) * tx / k, e = w0 + (e0 - w0) * (tx + 1) / k, n = n0 - (n0 - s0) * ty / k, s = n0 - (n0 - s0) * (ty + 1) / k;
        const lat = (n + s) / 2, gw = (e - w) * 111320 * Math.cos(lat * Math.PI / 180), gh = (n - s) * 110574, ratio = gh / gw;
        const pxW = ratio <= 1 ? cfg.px : Math.round(cfg.px / ratio), pxH = ratio <= 1 ? Math.round(cfg.px * ratio) : cfg.px, img = await retrying(() => renderMapPx([(w + e) / 2, lat], 0, pxW, pxH, gw, 1, infra, (QUAL[S.qual] || QUAL.std).q));
        const name = `files/${kind}_${t}.jpg`; zip.file(name, img.split(",")[1], { base64: true });
        kml.push(`<GroundOverlay><name>${pageId(p)} ${t}</name><drawOrder>1</drawOrder><Icon><href>${name}</href></Icon><LatLonBox><north>${n}</north><south>${s}</south><east>${e}</east><west>${w}</west><rotation>0</rotation></LatLonBox></GroundOverlay>`); } }
    zip.file("doc.kml", `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>TACTX MAP ${kind}</name>${kml.join("")}</Document></kml>`);
    saveBlob(await zip.generateAsync({ type: "blob", compression: "STORE" }), `tactx-${kind}.kmz`); setProg(t("KMZ ready."), 1, 1); }, true);
}
$("garmin").onclick = () => exportKmz("garmin", $("garmin")); $("atak").onclick = () => exportKmz("atak", $("atak"));

/* ---------- légende et guides ---------- */
const openPdf = (pdf, name) => { const w = window.open(pdf.output("bloburl"), "_blank"); if (!w) pdf.save(name); };
for (const [id, fn, name] of [["g-legend", "legend", "legend-metric.pdf"], ["g-print", "printing", "print-guide.pdf"], ["g-terrain", "terrain", "terrain-guide.pdf"]])
  $(id).onclick = () => run($(id), async () => { const J = window.jspdf && window.jspdf.jsPDF; if (!J) throw new Error("jsPDF introuvable");
    const pdf = new J({ unit: "mm", format: "letter" }); Legend[fn](pdf, { date: new Date().toISOString().slice(0, 10), host: location.host, lang: I18N.get() }); openPdf(pdf, name); });

$("g-tools").onclick = () => run($("g-tools"), async () => { const J = window.jspdf && window.jspdf.jsPDF; if (!J) throw new Error("jsPDF introuvable");
  const pdf = new J({ unit: "mm", format: S.paper, orientation: "portrait" }); Sheets.tools(pdf, { lang: S.slang || I18N.get(), scale: S.scale, date: new Date().toISOString().slice(0, 10), host: location.host }); openPdf(pdf, "tactx-tools.pdf"); });

/* ---------- import GPX / KML ---------- */
function showTrack(fc, fit = true) {
  S.gpx = fc && fc.features.length ? fc : null; GPXV++; $("gpxclr").disabled = !S.gpx; gs("gpx")?.setData(S.gpx || FC());
  const b = S.gpx && Track.bounds(S.gpx); if (fit && b) map.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: 60, maxZoom: 15, duration: 500 });
}
$("gpxf").onchange = async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  try { const fc = Track.parse(await f.text()); if (!fc.features.length) throw new Error("vide"); showTrack(fc); const n = fc.features.filter((x) => x.geometry.type === "Point").length;
    $("msg").textContent = t("Imported {0}: {1} track(s), {2} point(s).", f.name, fc.features.length - n, n); }
  catch { $("msg").textContent = t("Could not read this GPX / KML file."); } };
$("gpxclr").onclick = () => showTrack(null, false);

/* ---------- outil de mesure : distance, gisement de grille et magnétique, MGRS ---------- */
const MEAS = { on: false, pts: [] };
const fmtDist = (m) => (S.units === "imperial" ? (m >= 1609 ? `${(m / 1609.344).toFixed(2)} mi` : `${Math.round(m * 3.28084)} ft`) : m >= 1000 ? `${(m / 1000).toFixed(2)} km` : `${Math.round(m)} m`);
const deg3 = (a) => String(Math.round(a) % 360).padStart(3, "0") + "°", mils = (a) => String(Math.round(a * 6400 / 360) % 6400).padStart(4, "0");
function measRender() {
  const pts = MEAS.pts, line = pts.length > 1 ? [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: pts } }] : [];
  gs("meas")?.setData(FC([...line, ...pts.map((c, i) => ({ type: "Feature", properties: { n: i + 1 }, geometry: { type: "Point", coordinates: c } }))]));
  const el = $("mpanel"); el.hidden = !MEAS.on; if (!MEAS.on) return;
  el.replaceChildren(); const add = (txt) => { const d = document.createElement("div"); d.textContent = txt; el.append(d); };
  if (pts.length < 2) add(t("Measure: click points on the map.")); else {
    let tot = 0; for (let i = 1; i < pts.length; i++) tot += Geo.bearingDist(...pts[i - 1], ...pts[i]).m;
    const a = pts[pts.length - 2], b = pts[pts.length - 1], g = Geo.bearingDist(...a, ...b), z = Geo.zoneOf(a[0]), gam = Geo.convergence(a[0], a[1], z), dec = declination(a[1], a[0]);
    const grid = (g.az - gam + 360) % 360, mag = dec == null ? null : (g.az - dec + 360) % 360;
    add(t("Total: {0}", fmtDist(tot))); add(t("Last leg: {0}", fmtDist(g.m))); add(t("Grid bearing: {0} ({1} mils)", deg3(grid), mils(grid)));
    add(mag == null ? t("Magnetic bearing: —") : t("Magnetic bearing: {0} ({1} mils)", deg3(mag), mils(mag))); }
  if (pts.length) { const c = pts[pts.length - 1], z = Geo.zoneOf(c[0]), [e, n] = Geo.toUTM(c[0], c[1], z), d = document.createElement("div"); d.append(t("Last point: ")); const code = document.createElement("code"); code.textContent = Geo.mgrsFull(z, c[1], e, n); d.append(code); el.append(d); }
  const bu = document.createElement("button"); bu.className = "b"; bu.textContent = t("Undo point"); bu.onclick = () => { MEAS.pts.pop(); measRender(); };
  const bc = document.createElement("button"); bc.className = "b"; bc.textContent = t("Clear"); bc.onclick = () => { MEAS.pts = []; measRender(); };
  const bd = document.createElement("button"); bd.className = "b"; bd.textContent = t("Done"); bd.onclick = () => setMeasure(false); el.append(bu, bc, bd);
}
function setMeasure(on) { MEAS.on = on; $("meas").classList.toggle("on", on); map.getCanvas().style.cursor = on ? "crosshair" : ""; if (on) showGhost(null); else { MEAS.pts = []; showGhost(placeAt(map.getCenter())); } measRender(); }
$("meas").onclick = () => setMeasure(!MEAS.on);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && MEAS.on) setMeasure(false); });

/* ---------- cache local (hors ligne) : nginx garde les tuiles ; « Enregistrer cette zone » les précharge ---------- */
$("offl").checked = OFFLINE; $("prefetch").disabled = !OFFLINE;
$("offl").onchange = async (e) => { const on = e.target.checked, m = $("offmsg");
  if (on) { try { const r = await fetch(ROOT + "p/ofm/styles/liberty"); if (!r.ok) throw new Error(r.status); } catch { e.target.checked = false; m.textContent = t("Cache proxy not available here (use the Docker version)."); return; } }
  try { localStorage.setItem("offline", on ? "1" : "0"); } catch { /* stockage indisponible */ } location.reload(); };
const tileXY = (lon, lat, z) => { const n = 2 ** z, r = lat * Math.PI / 180; return [Math.floor((lon + 180) / 360 * n), Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)]; };
$("prefetch").onclick = async () => {
  const m = $("offmsg"); if (!S.pages.length) { m.textContent = t("Pick pages first."); return; }
  $("prefetch").disabled = true; ABORT.v = false;
  try {
    await buildStyle(S, INFRA, false); const vs = Object.values(BASE.sources).find((x) => x.type === "vector"); let tpl = (vs.tiles && vs.tiles[0]) || null;
    if (!tpl && vs.url) tpl = (await (await fetch(vs.url)).json()).tiles[0];
    const bb = S.pages.map(bboxOf), pad = 0.03, w = Math.min(...bb.map((b) => b[0])) - pad, s0 = Math.min(...bb.map((b) => b[1])) - pad, e = Math.max(...bb.map((b) => b[2])) + pad, n = Math.max(...bb.map((b) => b[3])) + pad, jobs = [];
    for (const [tplx, zmin, zmax] of [[tpl, 5, 14], [TERR, 5, 15], ...(S.marine ? [[SEAMARK, 5, 15]] : [])]) for (let z = zmin; z <= zmax; z++) { const [x0, y1] = tileXY(w, s0, z), [x1, y0] = tileXY(e, n, z);
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) jobs.push(tplx.replace("{z}", z).replace("{x}", x).replace("{y}", y)); }
    for (const f of ["Noto Sans Regular", "Noto Sans Bold", "Noto Sans Italic"]) for (const r of ["0-255", "256-511"]) jobs.push(BASE.glyphs.replace("{fontstack}", encodeURIComponent(f)).replace("{range}", r));
    if (jobs.length > 12000) throw new Error(t("Too many tiles ({0}). Pick a smaller area.", jobs.length));
    let done = 0, fail = 0; const q = [...jobs], work = async () => { while (q.length && !ABORT.v) { const u = q.shift(); try { const r = await fetch(u); if (!r.ok && r.status !== 404) fail++; } catch { fail++; } done++; if (done % 20 === 0) m.textContent = t("Cached {0} of {1} tiles…", done, jobs.length); } };
    await Promise.all(Array.from({ length: 6 }, work));
    m.textContent = ABORT.v ? t("Cancelled") : t("Area saved: {0} tiles ({1} failed).", jobs.length, fail);
  } catch (err) { m.textContent = t("Render failed: {0}", err.message); }
  $("prefetch").disabled = false;
};

prefDefaults(); loadHash(); syncUI(); refresh();
