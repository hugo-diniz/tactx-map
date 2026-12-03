/* UTM / MGRS / convergence. Nécessite proj4 (global). */
(function (root) {
  const D = Math.PI / 180;
  const COLS = ["ABCDEFGH", "JKLMNPQR", "STUVWXYZ"], ROWS = "ABCDEFGHJKLMNPQRSTUV";
  const def = (z, s) => `+proj=utm +zone=${z}${s ? " +south" : ""} +datum=WGS84 +units=m +no_defs`;
  const zoneOf = (lon) => Math.min(60, Math.max(1, Math.floor((lon + 180) / 6) + 1));
  const toUTM = (lon, lat, zone, south = lat < 0) => proj4(def(zone, south)).forward([lon, lat]);
  const fromUTM = (e, n, zone, south = false) => proj4(def(zone, south)).inverse([e, n]);
  const band = (lat) => "CDEFGHJKLMNPQRSTUVWX"[Math.min(19, Math.max(0, Math.floor((lat + 80) / 8)))];
  // Angle nord vrai -> nord de la grille (positif = GN à l'est). Négatif à l'ouest du méridien central.
  const convergence = (lon, lat, zone) => Math.atan(Math.tan((lon - (zone * 6 - 183)) * D) * Math.sin(lat * D)) / D;
  const pad = (v) => String(Math.floor(v) % 100).padStart(2, "0");
  function mgrs(zone, lat, e, n) {
    const c = COLS[(zone - 1) % 3][Math.floor(e / 100000) - 1];
    const r = ROWS[(Math.floor(n / 100000) + (zone % 2 === 0 ? 5 : 0)) % 20];
    return `${zone}${band(lat)}${c}${r} ${pad(e / 1000)} ${pad(n / 1000)}`;
  }
  // Référence MGRS complète à 1 m (digits=5), 10 m (4)… : « 31T CJ 98765 43210 »
  function mgrsFull(zone, lat, e, n, digits = 5) {
    const c = COLS[(zone - 1) % 3][Math.floor(e / 100000) - 1], r = ROWS[(Math.floor(n / 100000) + (zone % 2 === 0 ? 5 : 0)) % 20], f = Math.pow(10, 5 - digits);
    const q = (v) => String(Math.floor((v % 100000) / f)).padStart(digits, "0");
    return `${zone}${band(lat)} ${c}${r} ${q(e)} ${q(n)}`;
  }
  // Gisement vrai (°) et distance (m) entre deux points lon/lat
  function bearingDist(lon1, lat1, lon2, lat2) {
    const y = Math.sin((lon2 - lon1) * D) * Math.cos(lat2 * D), x = Math.cos(lat1 * D) * Math.sin(lat2 * D) - Math.sin(lat1 * D) * Math.cos(lat2 * D) * Math.cos((lon2 - lon1) * D);
    const a = Math.sin((lat2 - lat1) * D / 2) ** 2 + Math.cos(lat1 * D) * Math.cos(lat2 * D) * Math.sin((lon2 - lon1) * D / 2) ** 2;
    return { az: (Math.atan2(y, x) / D + 360) % 360, m: 12742018 * Math.asin(Math.sqrt(a)) };
  }
  // Analyse d'une référence MGRS (« 31TCJ 98 88 », « 31TCJ9888 ») -> [lon, lat] ou null
  function parseMGRS(txt) {
    const m = String(txt).toUpperCase().replace(/\s+/g, "").match(/^(\d{1,2})([C-X])([A-Z])([A-Z])(\d{0,10})$/);
    if (!m || m[5].length % 2) return null;
    const zone = +m[1], bi = "CDEFGHJKLMNPQRSTUVWX".indexOf(m[2]), ci = COLS[(zone - 1) % 3].indexOf(m[3]), ri = ROWS.indexOf(m[4]);
    if (zone < 1 || zone > 60 || bi < 0 || ci < 0 || ri < 0) return null;
    const half = m[5].length / 2, f = Math.pow(10, 5 - half), e = (ci + 1) * 100000 + (half ? +m[5].slice(0, half) * f : 0) + (half ? f / 2 : 50000);
    const n100 = ((ri - (zone % 2 === 0 ? 5 : 0)) % 20 + 20) % 20, nn = (half ? +m[5].slice(half) * f : 0) + (half ? f / 2 : 50000);
    const lo = -80 + 8 * bi, hi = lo + (bi === 19 ? 12 : 8);
    for (let k = 0; k < 5; k++) { const n = n100 * 100000 + k * 2000000 + nn, [lon, lat] = fromUTM(e, n, zone, false);
      if (lat >= lo - 0.5 && lat <= hi + 0.5) return [lon, lat]; }
    return null;
  }
  // Lignes de grille UTM dans une emprise lon/lat : [{kind:"E"|"N", v, coords:[[lon,lat]…]}], pas en m
  function gridLines(w, s, e, n, step, zone) {
    const cs = [[w, s], [e, s], [w, n], [e, n]].map(([x, y]) => toUTM(x, y, zone, false)), out = [];
    const E0 = Math.min(...cs.map((c) => c[0])), E1 = Math.max(...cs.map((c) => c[0])), N0 = Math.min(...cs.map((c) => c[1])), N1 = Math.max(...cs.map((c) => c[1]));
    if ((E1 - E0) / step > 80 || (N1 - N0) / step > 80) return out;
    for (let E = Math.ceil(E0 / step) * step; E <= E1; E += step) out.push({ kind: "E", v: E, coords: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => fromUTM(E, N0 + (N1 - N0) * i / 8, zone, false)) });
    for (let N = Math.ceil(N0 / step) * step; N <= N1; N += step) out.push({ kind: "N", v: N, coords: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => fromUTM(E0 + (E1 - E0) * i / 8, N, zone, false)) });
    return out;
  }
  root.Geo = { zoneOf, toUTM, fromUTM, band, convergence, mgrs, mgrsFull, bearingDist, parseMGRS, gridLines };
})(typeof window !== "undefined" ? window : globalThis);
