/* Mise en page du PDF (US Letter). Dépend de Geo, de l'objet jsPDF et de qrcode. Aucune dépendance au DOM. */
(function (root) {
  const PAPER = { letter: [215.9, 279.4], a4: [210, 297], a3: [297, 420] };       // mm, portrait
  const CARTOUCHE = 31.4;                                                          // bande du cartouche + marge (mm)
  /* cadre de la carte (mm) et dimensions de la feuille selon le papier et l'orientation ; cartouche en bas (portrait) ou à droite (paysage) */
  function frame(paper, orient) {
    const [a, b] = PAPER[paper] || PAPER.letter, land = orient === "landscape", [PW, PH] = land ? [b, a] : [a, b];
    if (!PAPER[paper] || paper === "letter") return land ? { W: 240, H: 200, PW, PH } : { W: 200, H: 240, PW, PH };
    return land ? { W: Math.floor(PW - 8 - CARTOUCHE), H: Math.floor(PH - 16), PW, PH } : { W: Math.floor(PW - 16), H: Math.floor(PH - 8 - CARTOUCHE), PW, PH };
  }
  const LETTER = { portrait: PAPER.letter, landscape: [PAPER.letter[1], PAPER.letter[0]] };
  const SIZE = { portrait: [200, 240], landscape: [240, 200] };        // US Letter (compatibilité)
  /* textes du cartouche, par langue de la feuille */
  const LX = {
    en: { SCALE: "SCALE", CONTOURS: "CONTOURS", GM: "G–M ANGLE", SWLAT: "SW LAT", SWLON: "SW LON", bar: "If the km bar is not 100 mm, the scale is wrong",
      decl: (d) => `Declination WMM2025 · map generated ${d}`, year: "per year", nots: "diagram not to scale", E: "E", W: "W", N: "N", S: "S",
      credit: "Data: © OpenStreetMap contributors · © OpenMapTiles · OpenFreeMap · AWS Terrain Tiles · WMM2025", all: "All layers shown.",
      warn: "Heights in m. Obstacles are volunteered OSM data, not for air navigation. Flood zones are not an official FEMA determination." },
    fr: { SCALE: "ÉCHELLE", CONTOURS: "COURBES", GM: "ANGLE G–M", SWLAT: "LAT SO", SWLON: "LON SO", bar: "Si la barre km ne mesure pas 100 mm, l'échelle est fausse",
      decl: (d) => `Déclinaison WMM2025 · carte générée le ${d}`, year: "par an", nots: "schéma hors échelle", E: "E", W: "O", N: "N", S: "S",
      all: "Toutes les couches affichées.",
      credit: "Données : © contributeurs OpenStreetMap · © OpenMapTiles · OpenFreeMap · AWS Terrain Tiles · WMM2025",
      warn: "Hauteurs en m. Les obstacles sont des données OSM bénévoles, non destinées à la navigation aérienne. Les zones inondables ne sont pas une détermination officielle de la FEMA." }
  };
  const M = 8, BLUE = [20, 90, 170];
  const spaced = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const dm = (v, pos, neg) => { const a = Math.abs(v); let d = Math.floor(a), m = Math.round((a - d) * 60); if (m === 60) { d++; m = 0; }
    return `${d}°${String(m).padStart(2, "0")}′${v >= 0 ? pos : neg}`; };
  const halo = (pdf, t, x, y, size, col = 0) => {
    pdf.setFontSize(size); pdf.setFont("helvetica", "bold"); const w = pdf.getTextWidth(t) + 1.2;
    pdf.setFillColor(255, 255, 255); pdf.rect(x - w / 2, y - size * 0.3, w, size * 0.42, "F");
    pdf.setTextColor(...[].concat(col)); pdf.text(t, x, y, { align: "center" }); pdf.setTextColor(0);
  };
  // points de croisement d'une grandeur (lat/lon) avec un bord, par interpolation
  const crossings = (sample, step) => { const out = [];
    for (let i = 1; i < sample.length; i++) { const a = sample[i - 1], b = sample[i], lo = Math.min(a.v, b.v), hi = Math.max(a.v, b.v);
      for (let k = Math.ceil(lo / step - 1e-9); k * step <= hi; k++) out.push({ pos: a.pos + (b.pos - a.pos) * (k * step - a.v) / (b.v - a.v), v: k * step }); }
    return out; };

  function draw(pdf, o) {
    const { p, scale, orient } = o, land = orient === "landscape", { W, H } = frame(o.paper, orient), X = LX[o.lang] || LX.en;
    const w = W / 1000 * scale, h = H / 1000 * scale;
    const px = (E) => M + (E - p.e) / w * W, py = (N) => M + H - (N - p.n) / h * H;
    const inside = ([x, y]) => x >= M && x <= M + W && y >= M && y <= M + H;
    pdf.addImage(o.img, "JPEG", M, M, W, H);

    // grille MGRS au km, repères tous les 100 m sur les lignes
    pdf.setDrawColor(0); pdf.setLineWidth(0.15);
    const G = scale <= 10000 ? 100 : scale >= 200000 ? 10000 : 1000, sub = G / 10;               // pas de la grille : 100 m en urbain, 1 km, 10 km pour les petites échelles
    const lab3 = (v) => (G >= 1000 ? String(v / 1000 % 100).padStart(2, "0") : String(Math.floor(v / 100) % 1000).padStart(3, "0"));
    const e1 = Math.ceil(p.e / G) * G, n1 = Math.ceil(p.n / G) * G;
    const gl = o.gridLines !== false, gn = o.gridNums !== false;
    for (let E = e1; E < p.e + w; E += G) { const x = px(E), t = lab3(E);
      if (gl) pdf.line(x, M, x, M + H); if (gn) { label(t, x, M + 3); label(t, x, M + H - 1.5); } }
    for (let N = n1; N < p.n + h; N += G) { const y = py(N), t = lab3(N);
      if (gl) pdf.line(M, y, M + W, y); if (gn) { label(t, M + 3.5, y); label(t, M + W - 3.5, y); } }
    pdf.setLineWidth(0.1);
    if (gl) for (let E = e1; E < p.e + w; E += G) for (let N = Math.ceil(p.n / sub) * sub; N < p.n + h; N += sub) if (N % G) { const y = py(N); pdf.line(px(E) - 0.7, y, px(E) + 0.7, y); }
    if (gl) for (let N = n1; N < p.n + h; N += G) for (let E = Math.ceil(p.e / sub) * sub; E < p.e + w; E += sub) if (E % G) { const x = px(E); pdf.line(x, py(N) - 0.7, x, py(N) + 0.7); }
    function label(t, x, y) { halo(pdf, t, x, y, 6.5); }
    // repères extérieurs tous les 100 m (plus longs au km)
    pdf.setLineWidth(0.15);
    for (let E = Math.ceil(p.e / sub) * sub; E < p.e + w; E += sub) { const x = px(E), l = E % G ? 1 : 2; pdf.line(x, M, x, M - l); pdf.line(x, M + H, x, M + H + l); }
    for (let N = Math.ceil(p.n / sub) * sub; N < p.n + h; N += sub) { const y = py(N), l = N % G ? 1 : 2; pdf.line(M, y, M - l, y); pdf.line(M + W, y, M + W + l, y); }

    // seconde notation : en bleu, hors cadre, à gauche et en bas
    if (o.sec === "utm" || o.sec === "ll") {
      pdf.setDrawColor(...BLUE); pdf.setTextColor(...BLUE); pdf.setFont("helvetica", "normal"); pdf.setFontSize(4.5); pdf.setLineWidth(0.15);
      let left = [], bottom = [];
      if (o.sec === "utm") {
        for (let N = n1; N < p.n + h; N += G) left.push({ pos: py(N), t: spaced(N) });
        for (let E = e1; E < p.e + w; E += G) bottom.push({ pos: px(E), t: spaced(E) });
      } else {
        const cs = [[p.e, p.n], [p.e + w, p.n + h]].map(([e, n]) => Geo.fromUTM(e, n, p.zone, p.south));
        const span = Math.max(Math.abs(cs[1][1] - cs[0][1]), Math.abs(cs[1][0] - cs[0][0]));
        const st = ([0.5, 1, 2, 5, 10, 30, 60].find((s) => span * 60 / s <= 6) || 60) / 60;
        const sl = Array.from({ length: 61 }, (_, i) => ({ pos: py(p.n + h * i / 60), v: Geo.fromUTM(p.e, p.n + h * i / 60, p.zone, p.south)[1] }));
        const sb = Array.from({ length: 61 }, (_, i) => ({ pos: px(p.e + w * i / 60), v: Geo.fromUTM(p.e + w * i / 60, p.n, p.zone, p.south)[0] }));
        left = crossings(sl, st).map((c) => ({ pos: c.pos, t: dm(c.v, "N", "S") })); bottom = crossings(sb, st).map((c) => ({ pos: c.pos, t: dm(c.v, "E", "W") }));
      }
      left.forEach((c) => { pdf.line(M, c.pos, M - 3, c.pos); pdf.text(c.t, M - 3.6, c.pos + pdf.getTextWidth(c.t) / 2, { angle: 90 }); });
      bottom.forEach((c) => { pdf.line(c.pos, M + H, c.pos, M + H + 3); pdf.text(c.t, c.pos, M + H + 5.8, { align: "center" }); });
      pdf.setDrawColor(0); pdf.setTextColor(0);
    }
    pdf.setLineWidth(0.4); pdf.rect(M, M, W, H);

    // ---- cartouche : coordonnées locales (u le long, v en travers) ; en bas (portrait) ou à droite, lisible de bas en haut (paysage)
    const x0 = land ? M + W + 3 : M, y0 = land ? M : M + H + 3, LEN = land ? H : W;
    const T = (u, v) => (land ? [x0 + v, M + H - u] : [x0 + u, y0 + v]);
    const tz = (pct) => pdf.internal.write(`${pct} Tz`);                                   // largeur des caractères (aspect condensé)
    const text = (t, u, v, al = "l", pct = 100) => { const wd = pdf.getTextWidth(t) * pct / 100; const uu = al === "r" ? u - wd : al === "c" ? u - wd / 2 : u;
      const [x, y] = T(uu, v); if (pct !== 100) tz(pct); pdf.text(t, x, y, land ? { angle: 90 } : undefined); if (pct !== 100) tz(100); };
    const line = (u1, v1, u2, v2) => pdf.line(...T(u1, v1), ...T(u2, v2));
    const rect = (u, v, ww, hh, st) => (land ? pdf.rect(x0 + v, M + H - u - ww, hh, ww, st) : pdf.rect(x0 + u, y0 + v, ww, hh, st));
    const poly = (pts, st) => { const a = pts.map(([u, v]) => T(u, v)); pdf.lines(a.slice(1).map((q, i) => [q[0] - a[i][0], q[1] - a[i][1]]), a[0][0], a[0][1], [1, 1], st, true); };
    const font = (b, s) => { pdf.setFont("helvetica", b ? "bold" : "normal"); pdf.setFontSize(s); };
    const mono = (b, s) => { pdf.setFont("courier", b ? "bold" : "normal"); pdf.setFontSize(s); };
    pdf.setTextColor(0); pdf.setDrawColor(0);
    const [slon, slat] = Geo.fromUTM(p.e, p.n, p.zone, p.south), U0 = 51.9, CS = LEN >= 200 ? 1 : 0.95;     // CS : resserre les colonnes si le cartouche est plus étroit (A4)
    const LH = 9.5, LW = LH * (root.LOGO_RATIO || 0.7445), UL = LW + 1.6;                        // logo à gauche de l'identifiant
    if (root.LOGO_PRINT) { if (land) pdf.addImage(root.LOGO_PRINT_ROT, "PNG", x0, M + H - LW, LH, LW); else pdf.addImage(root.LOGO_PRINT, "PNG", x0, y0 - 0.8, LW, LH); }
    font(1, 19.5); text(o.id, UL, 4.6, "l", 86);
    if (o.near) { let fs = 6.2; font(1, fs); while (pdf.getTextWidth(o.near) * 0.86 > U0 - 5.5 - UL && fs > 3.6) { fs -= 0.2; font(1, fs); } text(o.near, UL, 8.4, "l", 86); }
    font(0, 5); text(o.host || "tactx-map", U0 - 5.5, 11.3, "r"); if (o.sheet) { font(1, 5); text((o.lang === "fr" ? "Feuille " : "Sheet ") + o.sheet, U0 - 5.5, 16.2, "r"); font(0, 5); } text(X.decl(o.date), U0 - 5.5, 13.8, "r");
    const gm = o.decl == null ? null : o.decl - o.gamma, fa = (a) => `${Math.abs(a).toFixed(1)}° ${a < 0 ? X.W : X.E}`;
    const cols = [[X.SCALE, "1:" + scale.toLocaleString("en-US"), 0], ["CRS", "WGS84", 16.8], [X.SWLAT, slat.toFixed(4), 39.1], [X.SWLON, slon.toFixed(4), 55.8],
      [X.CONTOURS, o.contLabel || "—", 81.5], [X.GM, gm == null ? "—" : fa(gm), 107.7]];
    cols.forEach(([k, v, du], i) => { const u = U0 + du * CS; font(1, 5.4); text(k, u, 1.0, "l", 84); mono(i === 5, 7.2); text(v, u, 4.0); });
    // barres km (100 mm exacts) et miles : premier bloc subdivisé en 5, puis blocs alternés
    const bar = (total, step, v, h, unit, above) => { const mmPer = 100 / (0.1 * scale / (unit === "km" ? 1000 : 1609.344)), nb = Math.round(total / step + 1e-9); pdf.setLineWidth(0.15);
      for (let i = 0; i < nb; i++) { const u = U0 + i * step * mmPer, wd = step * mmPer;
        if (i === 0) for (let j = 0; j < 5; j++) { pdf.setFillColor(j % 2 ? 255 : 0); rect(u + j * wd / 5, v, wd / 5, h, "FD"); }
        else { pdf.setFillColor(i % 2 ? 255 : 0); rect(u, v, wd, h, "FD"); } }
      mono(0, 5.3); const ly = above ? v - 1.2 : v + h + 3.2;
      for (let i = 0; i <= nb; i++) { const u = U0 + i * step * mmPer, lab = String(+(i * step).toFixed(2)); if (i === nb) text(`${lab} ${unit}`, U0 + 100, ly, "r"); else text(lab, u, ly, i ? "c" : "l"); } };
    const km = 0.1 * scale / 1000; bar(km, km / 5, 7.5, 1.5, "km", true);
    font(0, 4.4); text(X.bar, U0 + 100, 11.7, "r", o.lang === "fr" ? 88 : 100);
    const miles = 0.1 * scale / 1609.344, mstep = miles >= 60 ? 10 : miles >= 25 ? 5 : miles >= 12 ? 2 : miles >= 6 ? 1 : miles >= 1.5 ? 0.5 : miles >= 0.6 ? 0.25 : 0.1; bar(Math.floor(miles / mstep) * mstep, mstep, 12.8, 1.5, "mi", false);
    // diagramme de déclinaison (angles ×5, « not to scale ») : GN vertical, TN (étoile), MN
    if (o.decl != null) {
      const ou = LEN - 23.7, ov = 16.2, Ln = 15.5, tip = (a) => [ou + Ln * Math.sin(a * 5 * Math.PI / 180), ov - Ln * Math.cos(a * 5 * Math.PI / 180)];
      const head = ([tu, tv], a, half) => { const dx = Math.sin(a * 5 * Math.PI / 180), dy = -Math.cos(a * 5 * Math.PI / 180), bu = tu - dx * 2.6, bv = tv - dy * 2.6, nx = -dy, ny = dx;
        poly(half ? [[tu, tv], [bu + nx * 1.3, bv + ny * 1.3], [bu, bv]] : [[tu, tv], [bu + nx * 0.9, bv + ny * 0.9], [bu - nx * 0.9, bv - ny * 0.9]], "F"); };
      pdf.setLineWidth(0.2); pdf.setFillColor(0); const tn = tip(-o.gamma), mn = tip(gm);
      line(ou, ov, ou, ov - Ln); head([ou, ov - Ln], 0); line(ou, ov, tn[0], tn[1]); line(ou, ov, mn[0], mn[1]); head(mn, gm, true);
      const star = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.8 : 1.9, a = i * Math.PI / 5; star.push([tn[0] + r * Math.sin(a), tn[1] - r * Math.cos(a)]); } poly(star, "F");
      font(1, 4.6); text("GN", ou, ov - Ln - 1.3, "c"); text("MN", mn[0] + 1.2, mn[1] + 0.6);
      font(0, 4.7); const gu = U0 + 107.7 * CS, zp = LEN >= 200 ? 100 : 88; text(`GN ${fa(o.gamma)}`, gu, 10.2, "l", zp); text(`MN ${fa(o.decl)}`, gu, 12.4, "l", zp);
      if (o.declRate != null) text(`${Math.abs(o.declRate).toFixed(2)}° ${o.declRate < 0 ? X.W : X.E} ${X.year}`, gu, 14.5, "l", zp); text(X.nots, gu, 16.6, "l", zp);
    }
    // QR : rouvre ces pages dans l'application
    const mkQR = (txt) => { for (const lv of ["M", "L"]) { try { const q = qrcode(0, lv); q.addData(txt); q.make(); return q; } catch { /* trop long */ } } return null; };
    const qr = (o.qr && mkQR(o.qr)) || mkQR(`geo:${o.clat.toFixed(5)},${o.clon.toFixed(5)}`);
    const n = qr.getModuleCount(), q = 15 / n; pdf.setFillColor(0);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) rect(LEN - 15 + c * q, 1.5 + r * q, q + 0.02, q + 0.02, "F");
    // mentions dans les marges : crédits à gauche, avertissements à droite (lisibles de bas en haut) ; en paysage, en haut et en bas
    const credit = o.credits || X.credit, warn = o.warn || X.warn + " " + (o.layers || X.all);
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(4.2); pdf.setTextColor(0);
    if (land) { pdf.text(credit, M, M + H + 7.4); pdf.text(warn, M + W, M - 3.2, { align: "right" }); }
    else { pdf.text(credit, o.sec === "utm" || o.sec === "ll" ? 2.4 : M - 2.6, M + H, { angle: 90 }); pdf.text(warn, M + W + 5.4, M + H, { angle: 90 }); }
  }
  root.PDFLayout = { draw, frame, PAPER, SIZE, LETTER, M };
})(typeof window !== "undefined" ? window : globalThis);
