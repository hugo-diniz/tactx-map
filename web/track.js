/* Import GPX / KML : points de passage (Point) et traces (LineString) en GeoJSON. Aucune dépendance au DOM, hors DOMParser (injectable pour les tests). */
(function (root) {
  const kids = (el, ...names) => [...el.getElementsByTagName("*")].filter((n) => names.includes(n.localName));
  const nameOf = (el) => { const n = kids(el, "name")[0]; return n ? n.textContent.trim() : ""; };
  const coords = (txt) => String(txt || "").trim().split(/\s+/).map((c) => c.split(",").map(Number)).filter((a) => a.length >= 2 && isFinite(a[0]) && isFinite(a[1])).map((a) => [a[0], a[1]]);
  function parse(text, Parser) {
    const P = Parser || root.DOMParser, doc = new P().parseFromString(String(text), "application/xml");
    if (!doc.documentElement || kids(doc, "parsererror").length) throw new Error("XML");
    const feats = [], add = (type, c, name) => { if (type === "Point" ? c && isFinite(c[0]) && isFinite(c[1]) : c && c.length > 1) feats.push({ type: "Feature", properties: { name: name || "" }, geometry: { type, coordinates: c } }); };
    const root0 = doc.documentElement.localName;
    if (root0 === "gpx") {
      for (const w of kids(doc, "wpt")) add("Point", [parseFloat(w.getAttribute("lon")), parseFloat(w.getAttribute("lat"))], nameOf(w));
      for (const trk of kids(doc, "trk")) for (const seg of kids(trk, "trkseg")) add("LineString", kids(seg, "trkpt").map((p) => [parseFloat(p.getAttribute("lon")), parseFloat(p.getAttribute("lat"))]), nameOf(trk));
      for (const r of kids(doc, "rte")) add("LineString", kids(r, "rtept").map((p) => [parseFloat(p.getAttribute("lon")), parseFloat(p.getAttribute("lat"))]), nameOf(r));
    } else if (root0 === "kml") {
      for (const pm of kids(doc, "Placemark")) { const name = nameOf(pm);
        for (const pt of kids(pm, "Point")) add("Point", coords(kids(pt, "coordinates")[0] && kids(pt, "coordinates")[0].textContent)[0], name);
        for (const ls of kids(pm, "LineString")) add("LineString", coords(kids(ls, "coordinates")[0] && kids(ls, "coordinates")[0].textContent), name);
        for (const pg of kids(pm, "Polygon")) add("LineString", coords(kids(pg, "coordinates")[0] && kids(pg, "coordinates")[0].textContent), name); }
    } else throw new Error("GPX/KML");
    return { type: "FeatureCollection", features: feats };
  }
  /* lignes de la liste des points : points de passage + départ / arrivée de chaque trace */
  function waypoints(fc, startLabel, endLabel) {
    const rows = [];
    for (const f of fc.features) {
      if (f.geometry.type === "Point") rows.push({ name: f.properties.name, ll: f.geometry.coordinates });
      else { const c = f.geometry.coordinates, nm = f.properties.name; rows.push({ name: `${startLabel}${nm ? " " + nm : ""}`, ll: c[0] }); rows.push({ name: `${endLabel}${nm ? " " + nm : ""}`, ll: c[c.length - 1] }); }
    }
    return rows;
  }
  const bounds = (fc) => { let b = null; for (const f of fc.features) for (const c of f.geometry.type === "Point" ? [f.geometry.coordinates] : f.geometry.coordinates) b = b ? [Math.min(b[0], c[0]), Math.min(b[1], c[1]), Math.max(b[2], c[0]), Math.max(b[3], c[1])] : [c[0], c[1], c[0], c[1]]; return b; };
  root.Track = { parse, waypoints, bounds };
  if (typeof module !== "undefined") module.exports = root.Track;
})(typeof window !== "undefined" ? window : globalThis);
