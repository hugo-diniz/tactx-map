global.proj4 = require("proj4");
require("../web/geo.js");
const assert = require("assert");
// Valeurs lues sur le PDF d'exemple : 31TCJ 98 88, SW LAT 44.1381, SW LON 1.7248, GN 0.9° W
const z = Geo.zoneOf(1.7248);
const [e, n] = Geo.toUTM(1.7248, 44.1381, z);
console.log({ z, e: Math.round(e), n: Math.round(n) });
assert.strictEqual(Geo.mgrs(z, 44.1381, Math.round(e / 1000) * 1000, Math.round(n / 1000) * 1000), "31TCJ 98 88");
const g = Geo.convergence(1.7248, 44.1381, z);
console.log("convergence", g.toFixed(2));
assert(Math.abs(g + 0.9) < 0.05);
const [lon, lat] = Geo.fromUTM(Math.round(e / 1000) * 1000, Math.round(n / 1000) * 1000, z);
assert(Math.abs(lat - 44.1381) < 0.01 && Math.abs(lon - 1.7248) < 0.02);
console.log("OK");
{ // recherche MGRS : le centre de la case 31TCJ 98 88 doit retomber près de 44.14 N / 1.73 E
  const r = Geo.parseMGRS("31TCJ 98 88"); console.log("parseMGRS", r);
  assert(Math.abs(r[1] - 44.1381) < 0.01 && Math.abs(r[0] - 1.7248) < 0.02);
  const r2 = Geo.parseMGRS("31TCJ9888"); assert(Math.abs(r2[1] - r[1]) < 1e-9);
  assert(Geo.parseMGRS("hello") === null && Geo.parseMGRS("31TCJ 988") === null);
  const g = Geo.gridLines(1.70, 44.12, 1.78, 44.18, 1000, 31); assert(g.length > 8 && g.every((l) => l.coords.length === 9));
  console.log("grille", g.length, "lignes OK");
}
