/* Nuancier de la charte : lit les jetons CSS réels, calcule le contraste WCAG contre le charbon et le papier. */
(function () {
  const N = [["--tx-ink","Encre","Fond profond, héros"],["--tx-char","Charbon","Fond principal"],["--tx-graphite","Graphite","Panneaux, sections alternées"],["--tx-steel","Acier","Filets, bordures"],["--tx-fog","Brume","Texte secondaire"],["--tx-bone","Os","Texte principal sur sombre"],["--tx-paper","Papier","Fond clair, feuille"],["--tx-olive","Olive","Action, repère (sur sombre)"],["--tx-olive-deep","Olive profond","Action sur fond clair"],["--tx-amber","Ambre","Nord, alerte douce"],["--tx-grid","Bleu grille","Repères de grille, « en cours »"],["--tx-alert","Alerte","Risque élevé, erreur"]];
  const cs = getComputedStyle(document.documentElement), lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4))); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b), hi = Math.max(x, y), lo = Math.min(x, y); return (hi + .05) / (lo + .05); };
  const box = document.getElementById("sw"), char = cs.getPropertyValue("--tx-char").trim(), paper = cs.getPropertyValue("--tx-paper").trim();
  for (const [v, n, u] of N) { const hex = cs.getPropertyValue(v).trim(); if (!/^#[0-9a-f]{6}$/i.test(hex)) continue; const d = document.createElement("div"); d.className = "chipc";
    const c = document.createElement("div"); c.className = "c"; c.style.background = hex; const t = document.createElement("div"); t.className = "t";
    const b = document.createElement("b"), s = document.createElement("small"); b.textContent = n; s.textContent = `${hex.toUpperCase()} · ${v}\n${u}\nCharbon ${ratio(hex, char).toFixed(1)}:1 · Papier ${ratio(hex, paper).toFixed(1)}:1`; s.style.whiteSpace = "pre-line"; t.append(b, s); d.append(c, t); box.append(d); }
})();
