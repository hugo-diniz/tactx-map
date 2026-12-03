/* Générateur PDF minimal (aucune dépendance) pour l'attestation : A4 paysage, polices standard Helvetica, vectoriel, QR code de vérification. */
const qrcode = require("./qrcode.js");
const W1 = "278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584".split(" ").map(Number);
const W2 = "278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584".split(" ").map(Number);
const FOLD = (c) => { const b = c.normalize("NFD").replace(/[̀-ͯ]/g, ""); return b.length ? b[0] : c; };
const CP = { "Œ": 0x8C, "œ": 0x9C, "’": 0x92, "‘": 0x91, "“": 0x93, "”": 0x94, "–": 0x96, "—": 0x97, "…": 0x85, "€": 0x80 };
const norm = (s) => String(s).replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
const width = (s, size, bold, sp = 0) => { const T = bold ? W2 : W1; let w = 0; for (const c of String(s)) { const b = FOLD(c).charCodeAt(0); w += (b >= 32 && b <= 126 ? T[b - 32] : 556) * size / 1000 + sp; } return w; };
const esc = (s) => { const out = []; for (const c of String(s)) { const code = CP[c] || (c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 63); if (code === 40 || code === 41 || code === 92) out.push(92); out.push(code); } return Buffer.from(out); };
const hex = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(" ");
const n = (v) => (Math.round(v * 100) / 100).toString();

function certPdf(c) {
  const PW = 841.89, PH = 595.28, ops = [];
  const fill = (h) => ops.push(Buffer.from(hex(h) + " rg\n")), stroke = (h) => ops.push(Buffer.from(hex(h) + " RG\n")), lw = (w) => ops.push(Buffer.from(n(w) + " w\n"));
  const rect = (x, y, w, h, mode) => ops.push(Buffer.from(`${n(x)} ${n(y)} ${n(w)} ${n(h)} re ${mode}\n`));
  const line = (x1, y1, x2, y2) => ops.push(Buffer.from(`${n(x1)} ${n(y1)} m ${n(x2)} ${n(y2)} l S\n`));
  const text = (s, x, y, size, bold, color, sp = 0, align = "l") => { s = norm(s); const w = width(s, size, bold, sp), x0 = align === "c" ? x - w / 2 : align === "r" ? x - w : x; fill(color); ops.push(Buffer.from(`BT /F${bold ? 2 : 1} ${n(size)} Tf ${n(sp)} Tc ${n(x0)} ${n(y)} Td (`), esc(s), Buffer.from(") Tj ET\n")); };
  const wrap = (s, max, size, bold) => { const lines = []; let cur = ""; for (const w of norm(s).split(/\s+/)) { const t = cur ? cur + " " + w : w; if (cur && width(t, size, bold) > max) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur); return lines; };
  const INK = "#1b2022", OLIVE = "#5f6b2a", MUTE = "#5b625c", LINE = "#cdcabc";
  fill("#f6f4ec"); rect(0, 0, PW, PH, "f");
  stroke(OLIVE); lw(2.2); rect(26, 26, PW - 52, PH - 52, "S"); lw(0.8); rect(33, 33, PW - 66, PH - 66, "S");
  // repère TACTX (carré charbon, angles olive, réticule)
  const mx = 62, my = PH - 100; fill("#151819"); rect(mx, my, 34, 34, "f"); stroke("#a9b36c"); lw(1.6);
  for (const [ax, ay, dx, dy] of [[mx + 4, my + 4, 1, 1], [mx + 30, my + 4, -1, 1], [mx + 4, my + 30, 1, -1], [mx + 30, my + 30, -1, -1]]) { line(ax, ay, ax + dx * 8, ay); line(ax, ay, ax, ay + dy * 8); }
  lw(1); line(mx + 17, my + 11, mx + 17, my + 23); line(mx + 11, my + 17, mx + 23, my + 17); fill("#a9b36c"); rect(mx + 15.5, my + 15.5, 3, 3, "f");
  text("TACTX FIELD", mx + 46, my + 10, 20, true, INK, 3);
  text("Cours v" + c.version, PW - 62, my + 12, 9, false, MUTE, 0, "r");
  text("ATTESTATION DE REUSSITE".replace("REUSSITE", "RÉUSSITE"), PW / 2, 415, 11, true, OLIVE, 5, "c");
  text("LECTURE DE CARTE ET SURVIE", PW / 2, 368, 38, true, INK, 1, "c");
  text("Il est attesté que", PW / 2, 332, 12, false, "#3b4245", 0, "c");
  let ns = 34; while (width(c.name, ns, true) > PW - 200 && ns > 16) ns -= 2; text(c.name, PW / 2, 286, ns, true, OLIVE, 0, "c");
  const nw = Math.min(PW - 160, Math.max(240, width(c.name, ns, true) + 40)); stroke(LINE); lw(0.8); line(PW / 2 - nw / 2, 276, PW / 2 + nw / 2, 276);
  const para = `a réussi l'examen final de la formation TACTX Field, parcours « Lecture de carte (militaire et outdoor) » et « Survie en milieu naturel »${c.mention ? ", avec mention" : ""}.`;
  wrap(para, 560, 12, false).forEach((l, i) => text(l, PW / 2, 248 - i * 17, 12, false, "#3b4245", 0, "c"));
  const sc = [["SCORE GLOBAL", Math.round(c.pct * 100) + " %"], ["LECTURE DE CARTE", Math.round(c.carte * 100) + " %"], ["SURVIE", Math.round(c.survie * 100) + " %"], ["MENTION", c.mention ? "Oui" : "-"]], bw = 130, gap = 12, x0 = PW / 2 - (bw * 4 + gap * 3) / 2;
  sc.forEach(([l, v], i) => { const x = x0 + i * (bw + gap); stroke(LINE); lw(0.8); rect(x, 150, bw, 46, "S"); text(v, x + bw / 2, 174, 18, true, INK, 0, "c"); text(l, x + bw / 2, 159, 7, false, MUTE, 1, "c"); });
  text("Délivrée le " + c.date, 62, 118, 10, false, INK);
  text("N° " + c.id, 62, 98, 14, true, INK, 1);
  const url = c.verifyUrl, vl = wrap("Vérification en ligne : " + url, 520, 7.5, false); vl.forEach((l, i) => text(l, 62, 80 - i * 10, 7.5, false, MUTE));
  wrap("Formation d'initiation, non diplômante : cette attestation ne constitue ni un diplôme d'État ni une qualification professionnelle.", 520, 7.5, false).forEach((l, i) => text(l, 62, 80 - (vl.length + i) * 10 - 4, 7.5, false, MUTE));
  // QR code vectoriel
  try { const q = qrcode(0, "M"); q.addData(url); q.make(); const m = q.getModuleCount(), cs = 2.5, size = m * cs, qx = PW - 62 - size, qy = 62; fill("#ffffff"); rect(qx - 5, qy - 5, size + 10, size + 10, "f"); stroke(LINE); lw(0.6); rect(qx - 5, qy - 5, size + 10, size + 10, "S"); fill("#000000"); for (let r = 0; r < m; r++) for (let k = 0; k < m; k++) if (q.isDark(r, k)) rect(qx + k * cs, qy + (m - 1 - r) * cs, cs + 0.05, cs + 0.05, "f"); } catch { /* sans QR */ }
  const stream = Buffer.concat(ops), objs = [];
  const add = (b) => { objs.push(Buffer.isBuffer(b) ? b : Buffer.from(b)); return objs.length; };
  add("<< /Type /Catalog /Pages 2 0 R >>"); add("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(PW)} ${n(PH)}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>`);
  add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"); add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  add(Buffer.concat([Buffer.from(`<< /Length ${stream.length} >>\nstream\n`), stream, Buffer.from("\nendstream")]));
  const clean = (s) => String(s).replace(/[()\\\r\n]/g, " ").replace(/[^\x20-\x7e]/g, "?");
  add(`<< /Title (Attestation TACTX Field ${clean(c.id)}) /Author (TACTX MW) /Subject (Attestation de réussite) /Producer (TACTX MW) >>`.replace("réussite", "reussite"));
  const parts = [Buffer.from("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n", "latin1")], off = [];
  let pos = parts[0].length; objs.forEach((o, i) => { off.push(pos); const b = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`), o, Buffer.from("\nendobj\n")]); parts.push(b); pos += b.length; });
  let xref = `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`; off.forEach((o) => { xref += String(o).padStart(10, "0") + " 00000 n \n"; });
  parts.push(Buffer.from(xref + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info 7 0 R >>\nstartxref\n${pos}\n%%EOF\n`));
  return Buffer.concat(parts);
}
module.exports = { certPdf };
