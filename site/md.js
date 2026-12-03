/* mini-markdown sûr : paragraphes, listes « - », **gras**, `code` — construit avec le DOM, jamais en HTML brut (partagé par le site et l'administration) */
(function () {
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  function inline(parent, s) { const re = /(\*\*[^*]+\*\*|`[^`]+`)/g; let last = 0, m; while ((m = re.exec(s))) { if (m.index > last) parent.append(s.slice(last, m.index)); const tok = m[0]; parent.append(tok[0] === "`" ? el("code", "", tok.slice(1, -1)) : el("strong", "", tok.slice(2, -2))); last = m.index + tok.length; } if (last < s.length) parent.append(s.slice(last)); }
  function md(text) { const box = el("div", "body"); let ul = null; for (const raw of String(text || "").split(/\r?\n/)) { const l = raw.trim(); if (!l) { ul = null; continue; }
      if (/^[-*•]\s+/.test(l)) { if (!ul) { ul = el("ul"); box.append(ul); } const li = el("li"); inline(li, l.replace(/^[-*•]\s+/, "")); ul.append(li); } else { ul = null; const p = el("p"); inline(p, l); box.append(p); } } return box; }

  window.TMW = { md, el };
})();
