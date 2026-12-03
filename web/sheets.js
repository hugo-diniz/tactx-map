/* Feuilles annexes du PDF : page d'assemblage (ordre et disposition des pages) et planche d'outils (règle, romer, rapporteur à l'échelle).
   Dépend de PDFLayout (formats de papier) et de l'objet jsPDF. Aucune dépendance au DOM. */
(function (root) {
  const TX = {
    en: { over: "ASSEMBLY", overSub: "Page order and layout", north: "N", order: "Pages are numbered north to south, then west to east.",
      each: (w, h, sc) => `Each page ${w} × ${h} km · 1:${fmtN(sc, "en")}`, page: "page", pages: "pages", sheet: (n, p) => `Sheet ${n} of ${p}`,
      tools: "TOOLS", toolsSub: (sc) => `Ruler, romer and protractor for 1:${fmtN(sc, "en")}`, print100: "Print at Actual size / 100 %. Check that the 100 mm bar below measures 100 mm.",
      ruler: "Distance ruler", romer: (k) => `Grid romer (${k} km square)`, romerH: "Place the corner on the point; read the tenths of the square east then north (e.g. 4.3 / 6.8).", prot: "Protractor (grid bearing, degrees)",
      wpt: "WAYPOINTS", wptSub: (n) => `${n} point${n > 1 ? "s" : ""} · MGRS to 1 m (WGS84)`, cols: ["#", "Name", "MGRS", "Lat, Lon", "Page"], none: "—",
      protH: "Align 0° with grid north (the grid lines). For a magnetic bearing, add or subtract the G–M angle shown in the collar.", mm: "Check bar: 100 mm", km: "km", m: "m", gen: (d, h) => `Generated ${d} · ${h}` },
    fr: { over: "ASSEMBLAGE", overSub: "Ordre et disposition des pages", north: "N", order: "Les pages sont numérotées du nord au sud, puis d'ouest en est.",
      each: (w, h, sc) => `Chaque page ${w} × ${h} km · 1:${fmtN(sc, "fr")}`, page: "page", pages: "pages", sheet: (n, p) => `Feuille ${n} sur ${p}`,
      tools: "OUTILS", toolsSub: (sc) => `Règle, romer et rapporteur pour le 1:${fmtN(sc, "fr")}`, print100: "Imprimez en taille réelle / 100 %. Vérifiez que la barre de 100 mm ci-dessous mesure bien 100 mm.",
      ruler: "Règle de distance", romer: (k) => `Romer de grille (carré de ${k} km)`, romerH: "Posez le coin sur le point ; lisez les dixièmes du carré vers l'est puis vers le nord (ex. 4,3 / 6,8).", prot: "Rapporteur (gisement de grille, degrés)",
      wpt: "POINTS DE PASSAGE", wptSub: (n) => `${n} point${n > 1 ? "s" : ""} · MGRS au mètre (WGS84)`, cols: ["#", "Nom", "MGRS", "Lat, Lon", "Page"], none: "—",
      protH: "Alignez le 0° sur le nord de la grille (lignes du quadrillage). Pour un azimut magnétique, ajoutez ou retranchez l'angle G–M du cartouche.", mm: "Barre de contrôle : 100 mm", km: "km", m: "m", gen: (d, h) => `Généré le ${d} · ${h}` }
  };
  const fmtN = (n, l) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, l === "fr" ? " " : ",");
  const dim = (pdf) => [pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight()];
  const head = (pdf, X, title, sub, W) => { pdf.setTextColor(0); pdf.setFont("helvetica", "bold"); pdf.setFontSize(18); pdf.text(title, 12, 18); pdf.setFontSize(8.5); pdf.setFont("helvetica", "normal"); pdf.text(sub, 12, 24);
    pdf.setLineWidth(0.4); pdf.setDrawColor(0); pdf.line(12, 27, W - 12, 27); };
  const foot = (pdf, X, o, W, H) => { pdf.setFont("helvetica", "normal"); pdf.setFontSize(6); pdf.setTextColor(90); pdf.text(X.gen(o.date, o.host || "tactx-map"), 12, H - 8); pdf.setTextColor(0); };

  /* page d'assemblage : o.items = [{ id, e, n }] déjà triés ; w, h = taille d'une page au sol (m) */
  function overview(pdf, o) {
    const X = TX[o.lang] || TX.en, [W, H] = dim(pdf), items = o.items, w = o.w, h = o.h;
    head(pdf, X, `${X.over} · ${items.length} ${items.length > 1 ? X.pages : X.page}`, `${X.overSub} · ${X.each(+(w / 1000).toFixed(2), +(h / 1000).toFixed(2), o.scale)}`, W);
    const e0 = Math.min(...items.map((i) => i.e)), n0 = Math.min(...items.map((i) => i.n)), e1 = Math.max(...items.map((i) => i.e + w)), n1 = Math.max(...items.map((i) => i.n + h));
    const ax = 14, ay = 34, aw = W - 28, ah = H - 34 - 30, k = Math.min(aw / (e1 - e0), ah / (n1 - n0)), ox = ax + (aw - (e1 - e0) * k) / 2, oy = ay + (ah - (n1 - n0) * k) / 2;
    const rx = (e) => ox + (e - e0) * k, ry = (n) => oy + (n1 - n) * k;
    pdf.setLineWidth(0.3);
    items.forEach((it, i) => {
      pdf.setFillColor(232, 238, 236); pdf.setDrawColor(0); pdf.rect(rx(it.e), ry(it.n + h), w * k, h * k, "FD");
      const cx = rx(it.e) + w * k / 2, cy = ry(it.n) - h * k / 2, fs = Math.max(8, Math.min(44, Math.min(w * k, h * k) * 0.5));
      pdf.setFont("helvetica", "bold"); pdf.setFontSize(fs); pdf.setTextColor(30, 60, 70); pdf.text(String(i + 1), cx, cy + fs * 0.12, { align: "center" });
      pdf.setFont("courier", "bold"); pdf.setFontSize(Math.max(5, Math.min(8, w * k / 11))); pdf.setTextColor(60); pdf.text(it.id, cx, cy + fs * 0.12 + Math.min(8, w * k / 8) + 1, { align: "center" });
      if (o.sheetNo) { pdf.setFont("helvetica", "normal"); pdf.setFontSize(5.5); pdf.text(X.sheet(o.sheetNo + i, o.sheetTotal), cx, ry(it.n) - 1.6, { align: "center" }); }
    });
    pdf.setTextColor(0);
    // flèche du nord
    const nx = W - 22, ny = 40; pdf.setFillColor(0); pdf.triangle(nx, ny - 10, nx - 3, ny, nx + 3, ny, "F"); pdf.setFont("helvetica", "bold"); pdf.setFontSize(9); pdf.text(X.north, nx, ny + 5, { align: "center" });
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(7); pdf.text(X.order, 12, H - 14);
    foot(pdf, X, o, W, H);
  }

  /* planche d'outils à l'échelle exacte (impression 100 %) */
  function tools(pdf, o) {
    const X = TX[o.lang] || TX.en, [W, H] = dim(pdf), sc = o.scale, mmKm = 1e6 / sc;        // mm par km au sol
    head(pdf, X, X.tools, X.toolsSub(sc), W);
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(7); pdf.text(X.print100, 12, 32);
    // barre de contrôle 100 mm
    pdf.setLineWidth(0.15); pdf.setFillColor(0); pdf.rect(12, 36, 50, 2, "F"); pdf.setFillColor(255); pdf.rect(62, 36, 50, 2, "FD"); pdf.setFontSize(6); pdf.text(X.mm, 12, 42);
    // règle de distance : graduée selon l'échelle (unité « ronde » d'au moins 12 mm), 10 subdivisions par unité
    let y = 52; pdf.setFont("helvetica", "bold"); pdf.setFontSize(9); pdf.text(X.ruler, 12, y); y += 6;
    const U = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].find((u) => u * mmKm >= 12) || 50, nU = Math.max(1, Math.min(12, Math.floor((W - 40) / (U * mmKm))));
    pdf.setLineWidth(0.2); pdf.setFont("courier", "normal"); pdf.setFontSize(6.5); pdf.line(12, y, 12 + nU * U * mmKm, y);
    for (let i = 0; i <= nU * 10; i++) { const x = 12 + i * U * mmKm / 10, whole = i % 10 === 0, half = i % 5 === 0;
      pdf.line(x, y, x, y + (whole ? 4 : half ? 3 : 1.8)); if (whole) pdf.text(String(+(i / 10 * U).toFixed(2)), x, y + 7, { align: "center" }); }
    pdf.text(X.km, 12 + nU * U * mmKm + 2, y + 1);
    // romer 1 km : carré gradué tous les 100 m
    const rk = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20].find((r) => r * mmKm >= 30) || 20; y += 18; pdf.setFont("helvetica", "bold"); pdf.setFontSize(9); pdf.text(X.romer(rk), 12, y); pdf.setFont("helvetica", "normal"); pdf.setFontSize(6.5); pdf.text(X.romerH, 12, y + 4.5, { maxWidth: W - 24 });
    const sz = Math.min(rk * mmKm, 90), r0 = [18, y + 14]; pdf.setLineWidth(0.12);
    for (let i = 0; i <= 10; i++) { const d = sz * i / 10, long = i % 5 === 0 ? 3 : 1.8;
      pdf.line(r0[0] + d, r0[1], r0[0] + d, r0[1] - long); pdf.line(r0[0], r0[1] + d, r0[0] - long, r0[1] + d); }
    pdf.setLineWidth(0.25); pdf.line(r0[0], r0[1], r0[0] + sz, r0[1]); pdf.line(r0[0], r0[1], r0[0], r0[1] + sz);
    pdf.setLineWidth(0.1); for (let i = 1; i <= 10; i++) { pdf.setDrawColor(150); pdf.line(r0[0] + sz * i / 10, r0[1], r0[0] + sz * i / 10, r0[1] + sz); pdf.line(r0[0], r0[1] + sz * i / 10, r0[0] + sz, r0[1] + sz * i / 10); } pdf.setDrawColor(0);
    pdf.setFont("courier", "normal"); pdf.setFontSize(6); for (let i = 0; i <= 10; i += 2) { pdf.text(String(i), r0[0] + sz * i / 10, r0[1] - 4, { align: "center" }); pdf.text(String(i), r0[0] - 4.5, r0[1] + sz * i / 10 + 1.2, { align: "right" }); }
    pdf.setFontSize(5.5); pdf.text(`${rk} km = ${+sz.toFixed(1)} mm`, r0[0] + sz + 3, r0[1] + sz, { align: "left" });
    // rapporteur 360° (rayon 52 mm), à droite du romer
    const cx = W - 12 - 56, cy = y + 14 + 52 + 2, R = 52; pdf.setFont("helvetica", "bold"); pdf.setFontSize(9); pdf.text(X.prot, cx - 56, y);
    pdf.setLineWidth(0.25); pdf.circle(cx, cy, R); pdf.circle(cx, cy, R - 12); pdf.setLineWidth(0.1);
    for (let a = 0; a < 360; a++) { const r = a * Math.PI / 180, l = a % 10 === 0 ? 5 : a % 5 === 0 ? 3.5 : 1.8; pdf.line(cx + Math.sin(r) * R, cy - Math.cos(r) * R, cx + Math.sin(r) * (R - l), cy - Math.cos(r) * (R - l)); }
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(5.5);
    for (let a = 0; a < 360; a += 10) { const r = a * Math.PI / 180, rr = R - 7.2; pdf.text(String(a), cx + Math.sin(r) * rr, cy - Math.cos(r) * rr + 0.8, { align: "center", angle: -a }); }
    pdf.setLineWidth(0.15); pdf.line(cx - R, cy, cx + R, cy); pdf.line(cx, cy - R, cx, cy + R); pdf.setFont("helvetica", "bold"); pdf.setFontSize(8); pdf.text("N", cx, cy - R - 1.6, { align: "center" });
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(6.5); pdf.text(X.protH, cx - 56, cy + R + 8, { maxWidth: 112 });
    foot(pdf, X, o, W, H);
  }
  /* liste des points de passage : o.rows = [{ name, mgrs, lat, lon, page }] ; plusieurs feuilles si besoin (o.newPage() fournie par l'appelant) */
  function waypoints(pdf, o) {
    const X = TX[o.lang] || TX.en, rows = o.rows, per = 38, xs = [12, 22, 90, 150, 0];
    for (let s = 0; s < rows.length; s += per) {
      if (s) o.newPage();
      const [W, H] = dim(pdf); head(pdf, X, X.wpt, X.wptSub(rows.length), W);
      pdf.setFont("helvetica", "bold"); pdf.setFontSize(7); pdf.setTextColor(60);
      X.cols.forEach((c, i) => pdf.text(c, i === 4 ? W - 12 : xs[i], 34, i === 4 ? { align: "right" } : undefined)); pdf.setLineWidth(0.2); pdf.line(12, 36, W - 12, 36);
      rows.slice(s, s + per).forEach((r, i) => { const y = 42 + i * 6.2; pdf.setTextColor(0); pdf.setFont("courier", "normal"); pdf.setFontSize(8);
        pdf.text(String(s + i + 1), xs[0], y); pdf.setFont("helvetica", "normal"); pdf.text(String(r.name || "").slice(0, 38), xs[1], y);
        pdf.setFont("courier", "bold"); pdf.text(r.mgrs, xs[2], y); pdf.setFont("courier", "normal"); pdf.text(`${r.lat.toFixed(5)}, ${r.lon.toFixed(5)}`, xs[3], y);
        pdf.text(r.page ? String(r.page) : X.none, W - 12, y, { align: "right" }); pdf.setDrawColor(210); pdf.line(12, y + 2, W - 12, y + 2); pdf.setDrawColor(0); });
      foot(pdf, X, o, W, H);
    }
  }
  root.Sheets = { overview, tools, waypoints };
  if (typeof module !== "undefined") module.exports = root.Sheets;
})(typeof window !== "undefined" ? window : globalThis);
