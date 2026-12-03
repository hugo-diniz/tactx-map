/* TACTX MW — jeu d'illustrations au trait (SVG en ligne, thème clair/sombre automatique via les variables de la charte).
   Usage : TMW_ILL.make("compass") → élément <div class="ill">…</div> ; TMW_ILL.names liste les illustrations.
   Style : trait fin arrondi, courbes de niveau comme motif de fond, olive = repère, ambre = point d'attention, bleu = eau. */
(function () {
  const css = ".ill{display:block}.ill svg{display:block;width:100%;height:auto}.ill svg *{vector-effect:none}" +
    ".il-k{fill:none;stroke:var(--tx);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}" +
    ".il-a{fill:none;stroke:var(--acc);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}" +
    ".il-h{fill:none;stroke:var(--acc2);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}" +
    ".il-w{fill:none;stroke:var(--info);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}" +
    ".il-m{fill:none;stroke:var(--mut);stroke-width:1.2;stroke-linecap:round;stroke-linejoin:round;opacity:.7}" +
    ".il-g{fill:none;stroke:var(--line);stroke-width:1.2}" +
    ".il-fa{fill:var(--acc);fill-opacity:.2;stroke:none}.il-fh{fill:var(--acc2);stroke:none}.il-fk{fill:var(--tx);stroke:none}.il-fw{fill:var(--info);fill-opacity:.22;stroke:none}.il-fp{fill:var(--field);stroke:none}.il-fpk{fill:var(--field);stroke:var(--tx);stroke-width:2;stroke-linejoin:round}.il-fpa{fill:var(--field);stroke:var(--acc);stroke-width:1.6}.il-fhl{fill:var(--acc2);fill-opacity:.2;stroke:none}" +
    ".il-t{font:600 10px var(--mono);fill:var(--acc);letter-spacing:.06em}.il-tm{font:500 9px var(--mono);fill:var(--mut);letter-spacing:.05em}";
  const r = (n) => Math.round(n * 10) / 10;
  /* boucle fermée irrégulière (courbe de niveau) : Catmull-Rom → Bézier, déterministe */
  function loop(cx, cy, rx, ry, wob, ph) {
    const n = 14, p = [];
    for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n, k = 1 + wob * (Math.sin(2 * a + ph) * .6 + Math.sin(3 * a + 2 * ph) * .4); p.push([cx + rx * k * Math.cos(a), cy + ry * k * Math.sin(a)]); }
    let d = "M" + r(p[0][0]) + "," + r(p[0][1]);
    for (let i = 0; i < n; i++) { const p0 = p[(i + n - 1) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n]; d += "C" + r(p1[0] + (p2[0] - p0[0]) / 6) + "," + r(p1[1] + (p2[1] - p0[1]) / 6) + " " + r(p2[0] - (p3[0] - p1[0]) / 6) + "," + r(p2[1] - (p3[1] - p1[1]) / 6) + " " + r(p2[0]) + "," + r(p2[1]); }
    return d + "Z";
  }
  const P = (c, d, x) => `<path class="${c}" d="${d}"${x || ""}/>`, C = (c, x, y, rr) => `<circle class="${c}" cx="${x}" cy="${y}" r="${rr}"/>`, L = (c, x1, y1, x2, y2) => `<line class="${c}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const T = (c, x, y, s, a) => `<text class="${c}" x="${x}" y="${y}"${a ? ` text-anchor="${a}"` : ""}>${s}</text>`;
  const bg = (n) => { let s = ""; for (let i = 0; i < n; i++) s += P("il-g", loop(250 + i * 6, 40 - i * 4, 40 + i * 22, 26 + i * 15, .12, i)); return s; };   // fond : courbes de niveau discrètes en haut à droite

  const I = {};
  I.relief = () => {
    let s = "", rad = [[120, 80], [98, 63], [76, 47], [54, 32], [32, 18]];
    rad.forEach(([a, b], i) => { s += P(i === 0 || i === 3 ? "il-a" : "il-k", loop(168 + i * 3, 104 - i * 2, a, b, .09, .4 + i * .5), i === 0 || i === 3 ? "" : ' style="stroke-width:1.5"'); });
    s += P("il-w", "M20,172C60,160 78,176 110,160S150,150 176,168 236,186 300,170") + P("il-fh", "M172,88l-6,10h12z") + T("il-tm", 184, 92, "412") + L("il-m", 20, 186, 300, 186);
    return s + [60, 100, 140, 180, 220, 260].map((x) => L("il-m", x, 186, x, 190)).join("");
  };
  I.sheet = () => {
    let s = P("il-fp", "M70,18h120v164H70z") + P("il-k", "M70,18h120v164H70z") + P("il-m", "M78,26h104v116H78z");
    s += [0, 1, 2].map((i) => L("il-g", 78 + 26 * (i + 1) + 0, 26, 78 + 26 * (i + 1), 142)).join("") + [0, 1, 2].map((i) => L("il-g", 78, 26 + 29 * (i + 1), 182, 26 + 29 * (i + 1))).join("");
    s += P("il-a", loop(128, 82, 34, 24, .12, .6)) + P("il-a", loop(128, 82, 18, 12, .14, 1.7), ' style="stroke-width:1.6"') + P("il-w", "M78,128C98,118 104,100 124,106S164,120 182,92") + C("il-fh", 134, 78, 3.2);
    s += T("il-tm", 78, 156, "1:25 000") + [0, 1, 2, 3].map((i) => `<rect class="${i % 2 ? "il-fpk" : "il-fk"}" x="${78 + i * 14}" y="160" width="14" height="5" style="stroke-width:1"/>`).join("") + T("il-tm", 78, 176, "0        1 km");
    s += P("il-k", "M166,158l6,14l-6-3l-6,3z") + T("il-t", 166, 156, "N", "middle");
    // légende à droite
    const rows = [["il-a", "M214,52h26", "Niveau"], ["il-w", "M214,76h26", "Cours d'eau"], ["il-k", "M214,100h26", "Route"], ["il-h", "M214,124h26", "Sentier"]];
    rows.forEach(([c, d, t], i) => { s += P(c, d) + T("il-tm", 248, 55 + i * 24, t); });
    return s + T("il-t", 214, 34, "LÉGENDE");
  };
  I.grid = () => {
    let s = P("il-fp", "M60,20h200v160H60z") + P("il-k", "M60,20h200v160H60z");
    for (let i = 1; i < 5; i++) s += L("il-g", 60 + i * 40, 20, 60 + i * 40, 180);
    for (let j = 1; j < 4; j++) s += L("il-g", 60, 20 + j * 40, 260, 20 + j * 40);
    s += P("il-m", loop(170, 100, 70, 44, .12, .2)) + P("il-m", loop(176, 98, 38, 22, .14, 1.4));
    ["98", "99", "00", "01"].forEach((t, i) => { s += T("il-tm", 100 + i * 40, 14, t, "middle"); }); ["90", "89", "88", "87"].forEach((t, i) => { s += T("il-tm", 52, 43 + i * 40, t, "end"); });
    // le point visé : 98 / 88 → cellule, repères, croix
    s += `<rect class="il-fa" x="100" y="100" width="40" height="40"/>` + L("il-a", 100, 14, 100, 140) + L("il-a", 56, 140, 260, 140) + P("il-k", "M120,120m-10,0h20M120,110v20") + C("il-h", 120, 120, 14) + C("il-fh", 120, 120, 3);
    s += `<rect class="il-fpa" x="170" y="152" width="84" height="22"/>` + T("il-t", 212, 167, "31T FJ 9888", "middle");
    return s;
  };
  I.compass = () => {
    const cx = 160, cy = 100; let s = C("il-k", cx, cy, 78) + C("il-m", cx, cy, 64);
    for (let a = 0; a < 360; a += 10) { const t = a % 90 === 0 ? 14 : a % 30 === 0 ? 9 : 5, rd = a * Math.PI / 180, x1 = cx + 78 * Math.sin(rd), y1 = cy - 78 * Math.cos(rd), x2 = cx + (78 - t) * Math.sin(rd), y2 = cy - (78 - t) * Math.cos(rd); s += L(a % 90 === 0 ? "il-k" : "il-m", r(x1), r(y1), r(x2), r(y2)); }
    s += T("il-t", cx, cy - 84, "N", "middle").replace('class="il-t"', 'class="il-t" style="font-size:13px"') + T("il-tm", cx + 86, cy + 3, "E") + T("il-tm", cx, cy + 96, "S", "middle") + T("il-tm", cx - 86, cy + 3, "O", "end");
    const ang = 35 * Math.PI / 180, nx = Math.sin(ang), ny = -Math.cos(ang), px = Math.cos(ang), py = Math.sin(ang), pt = (k, w) => `${r(cx + nx * k + px * w)},${r(cy + ny * k + py * w)}`;
    s += `<path class="il-fh" d="M${pt(52, 0)}L${pt(0, 9)}L${pt(0, -9)}Z"/><path class="il-k" d="M${pt(-52, 0)}L${pt(0, 9)}L${pt(0, -9)}Z" style="fill:var(--field)"/>` + C("il-fk", cx, cy, 3.4);
    const arc = (R, a0, a1) => { const p = (a) => [r(cx + R * Math.sin(a * Math.PI / 180)), r(cy - R * Math.cos(a * Math.PI / 180))]; const A = p(a0), B = p(a1); return `M${A}A${R},${R} 0 0 1 ${B}`; };
    s += P("il-a", arc(40, 0, 35)) + L("il-a", cx, cy, cx, cy - 46).replace('class="il-a"', 'class="il-a" stroke-dasharray="3 4"') + T("il-t", cx + 22, cy - 46, "35°");
    return s;
  };
  I.route = () => {
    let s = P("il-g", loop(90, 100, 70, 52, .1, .2)) + P("il-g", loop(96, 98, 40, 30, .12, 1.2)) + P("il-g", loop(240, 70, 56, 38, .1, .9)) + P("il-g", loop(242, 70, 28, 18, .12, 2));
    s += P("il-w", "M20,40C70,50 120,30 160,60S230,150 300,160");
    s += P("il-h", "M36,162C86,162 100,112 152,112S226,70 268,50", ' stroke-dasharray="1 9" style="stroke-width:3.4"');
    s += `<rect class="il-fk" x="30" y="156" width="12" height="12"/>` + C("il-a", 152, 112, 7) + C("il-fa", 152, 112, 7) + T("il-tm", 152, 135, "PC 1", "middle");
    s += L("il-k", 268, 50, 268, 26) + P("il-fh", "M268,26l20,6l-20,6z") + C("il-fk", 268, 50, 2.6);
    s += P("il-a", "M98,150l-14,-3l10,-9") + P("il-a", "M206,80l-13,5l5,-12");
    return s + T("il-tm", 36, 184, "DÉPART") + T("il-tm", 296, 60, "ARRIVÉE", "end");
  };
  I.terrain = () => {
    const prof = "M14,172L52,126L74,92L112,128L164,74L206,114L240,124L276,82L306,120";
    let s = bg(0) + `<path class="il-fa" d="${prof}L306,190L14,190Z"/>` + P("il-k", prof);
    s += `<path class="il-fhl" d="M164,66L276,66L276,82L240,124L206,114L164,74Z"/>`;
    for (let x = 176; x < 270; x += 12) s += L("il-h", x, 96 + (x > 236 ? (x - 236) * .2 : 0), x - 8, 104 + (x > 236 ? (x - 236) * .2 : 0)).replace('class="il-h"', 'class="il-h" style="stroke-width:1.1"');
    s += P("il-h", "M80,76L276,60", ' stroke-dasharray="6 5"');
    s += C("il-fk", 80, 76, 0) + C("il-k", 78, 68, 7) + C("il-fk", 78, 68, 2.4) + P("il-k", "M78,75v10");
    s += T("il-t", 214, 52, "ZONE MORTE", "middle").replace("il-t", "il-t") + P("il-a", "M276,60l-9,-2", "") + C("il-fh", 276, 82, 3.2);
    return s;
  };
  I.tools = () => {
    let s = P("il-m", "M246,20a14,14 0 1,0 0.1,0M232,20h28", "") ;
    s = "";
    // carte pliée
    s += P("il-fp", "M170,44l36,-12l38,12l36,-12v124l-36,12l-38,-12l-36,12z") + P("il-k", "M170,44l36,-12l38,12l36,-12v124l-36,12l-38,-12l-36,12z") + P("il-m", "M206,32v124M244,44v124");
    s += P("il-a", loop(224, 100, 14, 10, .12, 1), "") + P("il-w", "M176,126C192,114 206,134 224,122S258,108 276,116") + C("il-fh", 258, 86, 3.2);
    // téléphone
    s += `<rect class="il-fp" x="64" y="24" width="82" height="154" rx="12"/><rect class="il-k" x="64" y="24" width="82" height="154" rx="12"/><rect class="il-m" x="72" y="40" width="66" height="118" rx="3"/>`;
    s += L("il-k", 94, 31, 116, 31) + P("il-a", loop(105, 98, 24, 28, .12, .4)) + P("il-a", loop(105, 98, 12, 14, .14, 1.4), ' style="stroke-width:1.5"') + C("il-fh", 105, 98, 3.6) + C("il-h", 105, 98, 9);
    s += P("il-m", "M72,126h66M72,142h40") + L("il-k", 98, 168, 112, 168);
    // satellite
    s += P("il-m", "M150,40C170,20 220,16 262,28", ' stroke-dasharray="2 5"') + `<rect class="il-k" x="256" y="14" width="14" height="10" rx="2" transform="rotate(18 263 19)"/><path class="il-k" d="M247,22l8,-2M271,17l8,-2" />`;
    return s;
  };
  I.prep = () => {
    let s = P("il-fp", "M60,70c0,-20 14,-34 36,-34s36,14 36,34v104H60z") + P("il-k", "M60,70c0,-20 14,-34 36,-34s36,14 36,34v104H60z") + P("il-k", "M80,36v-8a16,16 0 0 1 32,0v8") + P("il-k", "M70,120h52v40H70z") + L("il-m", 70, 136, 122, 136) + P("il-a", "M60,86h72") + P("il-k", "M60,90c-10,2 -14,12 -14,24v30M132,90c10,2 14,12 14,24v30");
    s += `<rect class="il-fp" x="176" y="28" width="122" height="146" rx="6"/><rect class="il-k" x="176" y="28" width="122" height="146" rx="6"/><rect class="il-fa" x="176" y="28" width="122" height="22" rx="6"/>` + T("il-t", 188, 43, "CHECK-LIST");
    for (let i = 0; i < 5; i++) { const y = 70 + i * 21; s += P(i < 3 ? "il-h" : "il-m", `M188,${y}l5,6l10,-12`) + L(i < 3 ? "il-k" : "il-m", 212, y, 286 - (i * 9) % 24, y); }
    return s;
  };
  I.shelter = () => {
    let s = P("il-h", "M268,24a20,20 0 1 0 14,34a16,16 0 0 1 -14,-34z") + [[40, 30], [96, 52], [140, 24], [214, 36], [300, 100], [30, 90], [226, 72]].map(([x, y]) => P("il-h", `M${x - 4},${y}h8M${x},${y - 4}v8`, ' style="stroke-width:1.2"')).join("");
    const pine = (x, y, h) => { const d = `M${x},${y - h}l${h * .3},${h * .4}h${-h * .14}l${h * .28},${h * .34}h${-h * .12}l${h * .3},${h * .26}h${-h * 1.2}l${h * .3},${-h * .26}h${-h * .12}l${h * .28},${-h * .34}h${-h * .14}z`; return P("il-fa", d) + P("il-k", d) + L("il-k", x, y - h * .02, x, y); };
    s += pine(64, 170, 112) + pine(104, 170, 74) + pine(272, 170, 100);
    s += P("il-fp", "M132,170l38,-80l38,80z") + P("il-k", "M132,170l38,-80l38,80z") + P("il-k", "M170,90l-4,-12M170,90l4,-12") + P("il-fk", "M158,170l12,-32l12,32z", ' style="fill:var(--bg2)"') + P("il-k", "M158,170l12,-32l12,32") + P("il-m", "M170,138v32");
    s += L("il-k", 20, 170, 300, 170) + P("il-fh", "M226,170c-6,-9 -3,-16 3,-23c2,7 9,9 7,23z");
    return s;
  };
  I.water = () => {
    let s = P("il-w", "M14,150C70,120 96,176 150,148S250,96 306,128") + P("il-w", "M14,168C70,140 96,190 150,166S250,116 306,146", ' style="opacity:.5"') + P("il-fw", "M14,150C70,120 96,176 150,148S250,96 306,128L306,146C250,116 150,166 96,190 70,140 14,168Z", ' style="display:none"');
    s += P("il-fw", "M110,98c-22,-26 -34,-44 -34,-58a34,34 0 0 1 68,0c0,14 -12,32 -34,58z", ' style="fill-opacity:.3"').replace("il-fw", "il-fw") + P("il-w", "M110,98c-22,-26 -34,-44 -34,-58a34,34 0 0 1 68,0c0,14 -12,32 -34,58z") + P("il-w", "M92,50a18,18 0 0 0 -4,14", ' style="stroke-width:2.2"');
    s += P("il-fp", "M214,48h40v14l8,10v90h-56V72l8,-10z") + P("il-k", "M214,48h40v14l8,10v90h-56V72l8,-10z") + `<rect class="il-fk" x="212" y="38" width="44" height="10" rx="2"/>`;
    s += P("il-fw", "M206,104c8,-8 14,8 22,0s14,-8 22,0s14,8 14,0v66h-58z", ' style="fill-opacity:.35"') + P("il-w", "M206,104c8,-8 14,8 22,0s14,-8 22,0s14,8 14,0") + C("il-a", 224, 130, 2.6) + C("il-a", 240, 146, 2.6) + C("il-a", 230, 156, 2.6);
    return s;
  };
  I.fire = () => {
    let s = P("il-k", "M70,172a90,16 0 0 0 180,0", ' style="opacity:.0"') + `<ellipse class="il-m" cx="160" cy="172" rx="96" ry="12"/>` + [[78, 0], [112, 1], [208, 1], [242, 0]].map(([x, i]) => `<ellipse class="il-fpk" cx="${x}" cy="${i ? 170 : 168}" rx="12" ry="8"/>`).join("");
    s += P("il-fp", "M104,164L214,134", ' style="stroke:var(--tx);stroke-width:12;stroke-linecap:round"').replace('class="il-fp"', 'class="il-k"').replace('style="stroke:var(--tx);stroke-width:12', 'style="stroke:var(--tx);stroke-width:13') + P("il-fp", "M104,164L214,134", ' style="stroke:var(--field);stroke-width:9;stroke-linecap:round;fill:none"').replace('class="il-fp"', 'class="il-k"');
    s += P("il-k", "M216,164L106,134", ' style="stroke-width:13;stroke-linecap:round"') + P("il-k", "M216,164L106,134", ' style="stroke:var(--field);stroke-width:9;stroke-linecap:round"');
    s += P("il-fhl", "M160,28c14,24 40,38 40,72c0,26 -18,44 -40,44s-40,-18 -40,-44c0,-14 6,-24 14,-32c2,12 8,16 14,16c-6,-22 2,-40 12,-56z") + P("il-h", "M160,28c14,24 40,38 40,72c0,26 -18,44 -40,44s-40,-18 -40,-44c0,-14 6,-24 14,-32c2,12 8,16 14,16c-6,-22 2,-40 12,-56z");
    s += P("il-fh", "M160,86c8,12 18,20 18,36c0,12 -8,20 -18,20s-18,-8 -18,-20c0,-8 4,-12 8,-16c2,6 6,8 8,8c-4,-10 0,-20 2,-28z");
    return s + [[96, 60], [226, 48], [212, 82], [112, 92]].map(([x, y]) => C("il-fh", x, y, 2.4)).join("");
  };
  I.signal = () => {
    let s = P("il-fa", "M14,170L70,112L100,140L150,88L200,136L240,100L306,170Z") + P("il-k", "M14,170L70,112L100,140L150,88L200,136L240,100L306,170") + P("il-m", "M150,88l-9,11l8,-3l6,8l5,-9l8,3z");
    s += `<g transform="rotate(-18 90 130)"><rect class="il-fpk" x="66" y="118" width="48" height="28" rx="4"/><rect class="il-fa" x="71" y="123" width="38" height="18" rx="2"/></g>` + L("il-m", 46, 76, 74, 118);
    s += P("il-h", "M78,126L222,48", ' stroke-dasharray="7 6"') + P("il-h", "M78,126l-6,-14M78,126l-14,-6", "");
    // soleil
    s += C("il-h", 36, 48, 11) + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i * Math.PI / 4; return L("il-h", r(36 + 17 * Math.cos(a)), r(48 + 17 * Math.sin(a)), r(36 + 23 * Math.cos(a)), r(48 + 23 * Math.sin(a))); }).join("");
    // hélicoptère : cabine, queue, rotor, patins
    s += `<g transform="translate(232 40)"><path class="il-fpk" d="M-30,4c0,-14 12,-22 28,-22c14,0 22,8 24,22c0,6 -6,10 -14,10h-32c-4,0 -6,-4 -6,-10z"/><path class="il-k" d="M22,0L62,-6M62,-12l2,12"/><path class="il-m" d="M-24,-2h18v-10"/><path class="il-k" d="M-6,-18v-8M-36,-26h60"/><path class="il-k" d="M-30,22h44M-18,14v8M2,14v8"/></g>`;
    s += P("il-a", "M246,176l16,-18M262,176l-16,-18", ' style="stroke-width:3"') + C("il-m", 254, 167, 16);
    return s;
  };
  I.firstaid = () => {
    let s = `<rect class="il-fpk" x="104" y="16" width="112" height="112" rx="16"/>` + P("il-fh", "M148,36h24v24h24v24h-24v24h-24v-24h-24v-24h24z");
    s += P("il-h", "M14,162H92l12,-26 14,56 16,-70 14,48 10,-8H306", "").replace('class="il-h"', 'class="il-h" style="stroke-width:2.6"');
    s += `<g transform="rotate(-24 262 70)"><rect class="il-fpk" x="222" y="52" width="80" height="34" rx="12"/><rect class="il-fa" x="252" y="52" width="20" height="34"/><path class="il-m" d="M252,52v34M272,52v34"/>` + [[258, 62], [266, 62], [258, 76], [266, 76], [262, 69]].map(([x, y]) => C("il-fk", x, y, 1.2)).join("") + `</g>`;
    s += P("il-a", "M30,64c0,-12 18,-12 18,0c0,14 -18,18 -18,30c0,-12 -18,-16 -18,-30c0,-12 18,-12 18,0z", ' transform="translate(18 -6) scale(1)"').replace('d="M30,64c0,-12 18,-12 18,0c0,14 -18,18 -18,30c0,-12 -18,-16 -18,-30c0,-12 18,-12 18,0z"', 'd="M52,70c-6,-10 -22,-6 -22,6c0,12 22,26 22,26s22,-14 22,-26c0,-12 -16,-16 -22,-6z"').replace(' transform="translate(18 -6) scale(1)"', "");
    return s;
  };
  I.weather = () => {
    let s = P("il-fp", "M82,92a24,24 0 0 1 4,-47a34,34 0 0 1 64,-8a28,28 0 0 1 36,24a22,22 0 0 1 -6,31z") + P("il-k", "M82,92a24,24 0 0 1 4,-47a34,34 0 0 1 64,-8a28,28 0 0 1 36,24a22,22 0 0 1 -6,31z");
    s += P("il-fh", "M144,70l-18,34h14l-8,30l28,-40h-16l10,-24z");
    s += [[92, 108], [112, 120], [188, 106], [208, 118]].map(([x, y]) => L("il-w", x, y, x - 6, y + 14)).join("");
    s += `<g transform="translate(0 14)">` + P("il-fa", "M10,184L70,128L100,156L170,100L240,160L270,134L312,184Z") + P("il-k", "M10,184L70,128L100,156L170,100L240,160L270,134L312,184") + P("il-m", "M170,100l-12,14l10,-4l8,10l8,-10l12,4z");
    s += P("il-h", "M240,160L270,134", ' style="stroke-width:3"') + P("il-h", "M254,160a14,14 0 0 0 -4,-12") + `</g>` + T("il-t", 300, 190, "30–45°", "end");
    return s;
  };
  I.library = () => {
    let s = L("il-k", 24, 170, 214, 170) + L("il-m", 24, 174, 214, 174);
    const b = [[28, 18, 110, "il-fa"], [48, 14, 90, "il-fp"], [64, 22, 118, "il-fp"], [88, 16, 100, "il-fa"], [106, 20, 112, "il-fp"], [128, 14, 88, "il-fp"]];
    b.forEach(([x, w, h, f], i) => { s += `<rect class="${f}" x="${x}" y="${170 - h}" width="${w}" height="${h}" style="stroke:var(--tx);stroke-width:2"/>` + L("il-m", x, 170 - h + 14, x + w, 170 - h + 14) + L("il-m", x, 170 - 14, x + w, 170 - 14) + (i % 2 ? "" : C("il-fh", x + w / 2, 170 - h / 2, 2.4)); });
    s += `<g transform="rotate(14 168 150)"><rect class="il-fpk" x="150" y="62" width="26" height="108"/>` + L("il-m", 150, 78, 176, 78) + L("il-m", 150, 156, 176, 156) + `</g>`;
    s += P("il-fp", "M232,34h56l22,22v114h-78z") + P("il-k", "M232,34h56l22,22v114h-78z") + P("il-k", "M288,34v22h22") + `<rect class="il-fh" x="244" y="66" width="30" height="12"/>` + L("il-m", 244, 96, 296, 96) + L("il-m", 244, 110, 296, 110) + L("il-m", 244, 124, 280, 124) + T("il-t", 246, 76, "PDF");
    s += C("il-fp", 252, 150, 18).replace("il-fp", "il-a") + L("il-a", 264, 163, 282, 181).replace("il-a", "il-a") ;
    return s;
  };
  I.cert = () => {
    let s = P("il-fp", "M42,28h236v144H42z") + P("il-k", "M42,28h236v144H42z") + P("il-a", "M52,38h216v124H52z", ' style="stroke-width:1.2"');
    s += P("il-a", "M52,52v-14h14M254,38h14v14M268,148v14h-14M66,162H52v-14", ' style="stroke-width:3"') + P("il-k", "M160,50l-8,0M160,46v-10M160,64v10", ' style="stroke-width:0"') + C("il-k", 160, 56, 10) + P("il-fh", "M160,47l-3,8h6z") + L("il-k", 160, 56, 160, 56);
    s += T("il-t", 160, 86, "ATTESTATION", "middle").replace("il-t", "il-t") + L("il-k", 100, 106, 220, 106) + L("il-m", 114, 120, 206, 120) + L("il-m", 128, 132, 192, 132);
    s += C("il-fh", 232, 140, 18).replace("il-fh", "il-fh") + C("il-fp", 232, 140, 11) + C("il-k", 232, 140, 11) + P("il-fh", "M226,154l-6,26l12,-8l12,8l-6,-26z") + P("il-a", "M227,140l4,4l7,-8");
    return s;
  };

  const make = (name) => { const d = document.createElement("div"); d.className = "ill"; d.setAttribute("role", "img"); d.innerHTML = `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${(I[name] || I.relief)()}</svg>`; return d; };
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  window.TMW_ILL = { make, names: Object.keys(I) };
  document.querySelectorAll("[data-ill]").forEach((n) => n.appendChild(make(n.dataset.ill)));
})();
