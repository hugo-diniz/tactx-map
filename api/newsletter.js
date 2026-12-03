/* Newsletter : abonnés (double confirmation), rédaction bilingue dans l'administration, envoi progressif par SMTP, désabonnement en un clic.
   Dépend du courrier (SMTP_HOST + PUBLIC_URL) : sans lui, tout est désactivé (enabled = false). */
"use strict";
const crypto = require("node:crypto");
const EMAIL = /^[^\s@<>"',;]{1,64}@[^\s@<>"',;]{1,190}\.[^\s@<>"',;]{2,}$/;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const err = (m, code = 400) => Object.assign(new Error(m), { code });
const now = () => new Date().toISOString();

/* Markdown pour e-mail : paragraphes, ## titres, listes « - », > citation, --- filet, [[Bouton]](https://lien) seul sur sa ligne, **gras**, `code`, [texte](https://lien).
   Tout le reste est du texte échappé. Styles en ligne (les clients de messagerie ignorent les feuilles de style). */
const C = { ink: "#1b2022", mut: "#5b625c", olive: "#a9b36c", deep: "#5c6b2b", amber: "#e08a2b", char: "#151819", paper: "#f4f2e9", card: "#fbfaf5", line: "#cdcabc", bone: "#ebe8de" };
const SANS = "Arial,Helvetica,sans-serif", COND = "'Barlow Condensed','Arial Narrow',Arial,Helvetica,sans-serif", MONO = "'IBM Plex Mono',Menlo,Consolas,'Courier New',monospace";
function inline(s) {
  return esc(s).replace(/`([^`]+)`/g, `<code style="font-family:${MONO};font-size:14px;background:#eae7db;padding:1px 5px">$1</code>`).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (m, t, u) => `<a href="${u}" style="color:${C.deep};text-decoration:underline">${t}</a>`);
}
function mdHtml(src) {
  const out = []; let list = false, quote = [];
  const close = () => { if (list) { out.push("</ul>"); list = false; } };
  const flushQuote = () => { if (quote.length) { out.push(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px"><tr><td style="background:#eae7db;border-left:4px solid ${C.amber};padding:12px 16px;font:15px/1.55 ${SANS};color:#3b4245">${quote.map(inline).join("<br>")}</td></tr></table>`); quote = []; } };
  for (const raw of String(src || "").replace(/\r\n?/g, "\n").split("\n")) {
    const l = raw.trimEnd(); let m;
    if ((m = l.match(/^>\s?(.*)$/))) { close(); quote.push(m[1]); continue; } flushQuote();
    if (!l.trim()) { close(); continue; }
    if ((m = l.match(/^#{1,3}\s+(.*)$/))) { close(); out.push(`<h2 style="font:600 24px/1.1 ${COND};text-transform:uppercase;letter-spacing:.02em;color:${C.ink};margin:26px 0 10px;padding-left:10px;border-left:4px solid ${C.olive}">${inline(m[1])}</h2>`); }
    else if (/^(-{3,}|\*{3,})$/.test(l.trim())) { close(); out.push(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0"><tr><td style="border-top:1px solid ${C.line};font-size:0;line-height:0;height:1px">&nbsp;</td></tr></table>`); }
    else if ((m = l.trim().match(/^\[\[([^\]]+)\]\]\((https?:\/\/[^\s)]+)\)$/))) { close(); out.push(`<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 20px"><tr><td style="background:${C.olive};border-radius:2px"><a href="${m[2]}" style="display:inline-block;padding:13px 26px;font:700 15px ${SANS};letter-spacing:.03em;color:#14180a;text-decoration:none">${esc(m[1])} &rarr;</a></td></tr></table>`); }
    else if ((m = l.match(/^[-*]\s+(.*)$/))) { if (!list) { out.push(`<ul style="margin:0 0 16px;padding-left:22px;color:${C.olive};font-size:16px">`); list = true; } out.push(`<li style="margin:0 0 7px"><span style="color:${C.ink}">${inline(m[1])}</span></li>`); }
    else { close(); out.push(`<p style="margin:0 0 16px;font:16px/1.6 ${SANS};color:${C.ink}">${inline(l)}</p>`); }
  }
  close(); flushQuote(); return out.join("\n");
}
const mdText = (src) => String(src || "").replace(/\r\n?/g, "\n").replace(/^\[\[([^\]]+)\]\]\((https?:\/\/[^\s)]+)\)\s*$/gm, "$1 : $2").replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, "$1 ($2)").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/`([^`]+)`/g, "$1").replace(/^#{1,3}\s+/gm, "").replace(/^\*\s+/gm, "- ").replace(/^(-{3,}|\*{3,})$/gm, "----------");
const ILL = ["relief", "sheet", "grid", "compass", "route", "terrain", "tools", "prep", "shelter", "water", "fire", "signal", "firstaid", "weather", "library", "cert"];

const T = {
  fr: { unsub: "Se désabonner", why: "Vous recevez ce message parce que vous êtes abonné(e) à la newsletter TACTX MW.", site: "Ouvrir le site",
    cSubject: "Confirmez votre abonnement à la newsletter TACTX MW", cBody: "Bonjour,\n\nPour recevoir la newsletter TACTX MW, confirmez votre adresse en ouvrant ce lien :\n\n{url}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message : vous ne recevrez rien.\n" },
  en: { unsub: "Unsubscribe", why: "You are receiving this message because you subscribed to the TACTX MW newsletter.", site: "Open the site",
    cSubject: "Confirm your subscription to the TACTX MW newsletter", cBody: "Hello,\n\nTo receive the TACTX MW newsletter, confirm your address by opening this link:\n\n{url}\n\nIf you did not ask for this, ignore this message: you will receive nothing.\n" },
};

function createNewsletter({ db, sign, mail, base, log = () => {}, env = process.env }) {
  const enabled = !!(mail && mail.enabled && base);
  const tokenOf = (id, email) => id + "." + sign("nl:" + id + ":" + email).slice(0, 32);
  const fromToken = (t) => {
    const m = String(t || "").match(/^(\d{1,12})\.([A-Za-z0-9_-]{32})$/); if (!m) return null;
    const r = db.prepare("SELECT * FROM subscribers WHERE id=?").get(+m[1]); if (!r) return null;
    const a = Buffer.from(tokenOf(r.id, r.email)), b = Buffer.from(t); return a.length === b.length && crypto.timingSafeEqual(a, b) ? r : null;
  };
  const lang = (l) => (l === "en" ? "en" : "fr");
  const unsubUrl = (r) => `${base}/newsletter/?unsub=${encodeURIComponent(tokenOf(r.id, r.email))}`;
  const apiUnsub = (r) => `${base}/api/newsletter/unsubscribe?t=${encodeURIComponent(tokenOf(r.id, r.email))}`;

  /* ---------- abonnements ---------- */
  async function confirmMail(r) {
    const t = T[lang(r.lang)], url = `${base}/newsletter/?confirm=${encodeURIComponent(tokenOf(r.id, r.email))}`;
    return mail.trySend({ to: r.email, subject: t.cSubject, text: t.cBody.replace("{url}", url) });
  }
  /* public : toujours la même réponse (pas de divulgation des adresses déjà inscrites). verified = adresse déjà prouvée (compte confirmé). */
  async function subscribe({ email, name = "", lang: l = "fr", source = "site", verified = false }) {
    email = String(email || "").trim().toLowerCase(); if (!EMAIL.test(email)) throw err(lang(l) === "en" ? "Please enter a valid email address." : "Saisissez une adresse e-mail valide.");
    if (!enabled) throw err("Newsletter indisponible.", 503);
    let r = db.prepare("SELECT * FROM subscribers WHERE email=?").get(email);
    if (r && r.status === "active") return { pending: false };
    const st = verified ? "active" : "pending";
    if (!r) { const id = db.prepare("INSERT INTO subscribers(email,name,lang,status,source,created_at,confirmed_at) VALUES(?,?,?,?,?,?,?)").run(email, String(name).slice(0, 120), lang(l), st, source, now(), st === "active" ? now() : null).lastInsertRowid; r = db.prepare("SELECT * FROM subscribers WHERE id=?").get(id); }
    else db.prepare("UPDATE subscribers SET status=?, lang=?, unsub_at=NULL, confirmed_at=? WHERE id=?").run(st, lang(l), st === "active" ? now() : r.confirmed_at, r.id);
    if (st === "pending") { r = db.prepare("SELECT * FROM subscribers WHERE id=?").get(r.id); await confirmMail(r); }
    return { pending: st === "pending" };
  }
  const confirm = (t) => { const r = fromToken(t); if (!r) throw err("Lien invalide.", 400); db.prepare("UPDATE subscribers SET status='active', confirmed_at=?, unsub_at=NULL WHERE id=?").run(now(), r.id); return { lang: r.lang }; };
  const unsubscribe = (t) => { const r = fromToken(t); if (!r) throw err("Lien invalide.", 400); db.prepare("UPDATE subscribers SET status='unsub', unsub_at=? WHERE id=?").run(now(), r.id); return { lang: r.lang }; };
  const forEmail = (email) => db.prepare("SELECT status FROM subscribers WHERE email=?").get(String(email).toLowerCase());
  const unsubEmail = (email) => { db.prepare("UPDATE subscribers SET status='unsub', unsub_at=? WHERE email=? AND status!='unsub'").run(now(), String(email).toLowerCase()); };

  /* ---------- administration : abonnés ---------- */
  const counts = () => { const o = { active: 0, pending: 0, unsub: 0 }; for (const r of db.prepare("SELECT status, COUNT(*) n FROM subscribers GROUP BY status").all()) o[r.status] = r.n; return o; };
  const subscribers = ({ q = "", status = "" } = {}) => db.prepare("SELECT id,email,name,lang,status,source,created_at,confirmed_at,unsub_at FROM subscribers WHERE (?='' OR status=?) AND (?='' OR email LIKE ? OR name LIKE ?) ORDER BY id DESC LIMIT 1000").all(status, status, q, "%" + q + "%", "%" + q + "%");
  function addMany(text, l = "fr") {
    const seen = new Set(), res = { added: 0, existing: 0, invalid: [] };
    for (let e of String(text || "").split(/[\s,;]+/).filter(Boolean)) {
      e = e.toLowerCase(); if (seen.has(e)) continue; seen.add(e); if (!EMAIL.test(e)) { res.invalid.push(e.slice(0, 80)); continue; }
      const r = db.prepare("SELECT status FROM subscribers WHERE email=?").get(e);
      if (!r) { db.prepare("INSERT INTO subscribers(email,lang,status,source,created_at,confirmed_at) VALUES(?,?,'active','admin',?,?)").run(e, lang(l), now(), now()); res.added++; }
      else res.existing++;                                                  // un désabonné n'est jamais réinscrit par l'administrateur
    }
    return res;
  }
  const removeSub = (id) => { db.prepare("DELETE FROM newsletter_sends WHERE sub_id=?").run(id); return db.prepare("DELETE FROM subscribers WHERE id=?").run(id).changes > 0; };
  const csv = () => "email,nom,langue,statut,source,inscrit\n" + db.prepare("SELECT email,name,lang,status,source,created_at FROM subscribers ORDER BY id").all().map((r) => [r.email, r.name, r.lang, r.status, r.source, r.created_at].map((v) => { v = String(v == null ? "" : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }).join(",")).join("\n") + "\n";

  /* ---------- rédaction ---------- */
  const str = (v, n) => String(v == null ? "" : v).slice(0, n);
  const list = () => db.prepare("SELECT id,subject_fr,subject_en,audience,illustration,status,created_at,updated_at,sent_at,total,ok,failed FROM newsletters ORDER BY id DESC LIMIT 100").all();
  const get = (id) => db.prepare("SELECT * FROM newsletters WHERE id=?").get(id);
  function save(b) {
    const n = { subject_fr: str(b.subject_fr, 200).trim(), subject_en: str(b.subject_en, 200).trim(), body_fr: str(b.body_fr, 60000), body_en: str(b.body_en, 60000), audience: ["all", "fr", "en"].includes(b.audience) ? b.audience : "all", illustration: ILL.includes(b.illustration) || b.illustration === "none" ? b.illustration : "relief" };
    if (!n.subject_fr && !n.subject_en) throw err("Un objet (FR ou EN) est requis.");
    if (!n.body_fr.trim() && !n.body_en.trim()) throw err("Un texte (FR ou EN) est requis.");
    if (b.id) { const r = get(+b.id); if (!r) throw err("Introuvable.", 404); if (r.status !== "draft") throw err("Une newsletter envoyée n'est plus modifiable : dupliquez-la.", 409);
      db.prepare("UPDATE newsletters SET subject_fr=?,subject_en=?,body_fr=?,body_en=?,audience=?,illustration=?,updated_at=? WHERE id=?").run(n.subject_fr, n.subject_en, n.body_fr, n.body_en, n.audience, n.illustration, now(), r.id); return get(r.id); }
    const id = db.prepare("INSERT INTO newsletters(subject_fr,subject_en,body_fr,body_en,audience,illustration,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)").run(n.subject_fr, n.subject_en, n.body_fr, n.body_en, n.audience, n.illustration, now(), now()).lastInsertRowid;
    return get(id);
  }
  const del = (id) => { const r = get(id); if (!r) return false; if (r.status === "sending") throw err("Envoi en cours.", 409); db.prepare("DELETE FROM newsletter_sends WHERE news_id=?").run(id); db.prepare("DELETE FROM newsletters WHERE id=?").run(id); return true; };
  const duplicate = (id) => { const r = get(id); if (!r) throw err("Introuvable.", 404); return save({ ...r, id: undefined, subject_fr: r.subject_fr, audience: r.audience }); };

  /* message pour un destinataire : sa langue, sinon l'autre si elle manque */
  function compose(n, l, sub) {
    l = lang(l); const o = l === "fr" ? "en" : "fr"; const subject = n["subject_" + l] || n["subject_" + o], body = n["body_" + l] || n["body_" + o], tl = n["body_" + l] ? l : o, t = T[tl];
    const link = sub ? unsubUrl(sub) : base + "/newsletter/?unsub=…", sig = str(env.NEWSLETTER_FOOTER, 400), ill = ILL.includes(n.illustration) ? n.illustration : n.illustration === "none" ? "" : "relief";
    const text = mdText(body).trim() + `\n\n--\n${t.why}\n${t.unsub} : ${link}\n${sig ? sig + "\n" : ""}`;
    const date = new Date().toLocaleDateString(tl === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric" }), pre = mdText(body).replace(/\s+/g, " ").trim().slice(0, 110);
    const seg = Array.from({ length: 12 }, (_, i) => `<td width="8.33%" height="6" style="background:${i % 2 ? C.char : C.olive};font-size:0;line-height:0">&nbsp;</td>`).join("");
    const bar = [0, 1, 2, 3].map((i) => `<td width="30" height="6" style="background:${i % 2 ? C.card : C.olive};font-size:0;line-height:0">&nbsp;</td>`).join("");
    const html = `<!doctype html><html lang="${tl}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:${C.paper}"><div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.paper}">${esc(pre)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper}"><tr><td align="center" style="padding:24px 10px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:${C.card};border:1px solid ${C.line}">
<tr><td style="background:${C.char};padding:16px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
  <td width="44" valign="middle"><a href="${esc(base)}"><img src="${esc(base)}/brand/email/mark.png" width="36" height="36" alt="TACTX" style="display:block;border:0"></a></td>
  <td valign="middle"><a href="${esc(base)}" style="text-decoration:none;font:700 20px ${COND};letter-spacing:.14em;color:${C.olive};text-transform:uppercase">TACTX <span style="color:${C.bone}">MW</span></a><div style="font:11px ${MONO};letter-spacing:.2em;color:#9aa09a;text-transform:uppercase">Military Work</div></td>
  <td align="right" valign="middle" style="font:11px ${MONO};letter-spacing:.18em;color:${C.olive};text-transform:uppercase">Newsletter</td></tr></table></td></tr>
${ill ? `<tr><td style="background:#0e1011;border-bottom:4px solid ${C.olive};font-size:0;line-height:0"><img src="${esc(base)}/brand/email/ill-${ill}.png" width="600" alt="" style="display:block;width:100%;height:auto;border:0"></td></tr>` : `<tr><td style="background:${C.olive};height:4px;font-size:0;line-height:0">&nbsp;</td></tr>`}
<tr><td style="padding:30px 36px 8px"><div style="font:12px ${MONO};letter-spacing:.16em;color:${C.deep};text-transform:uppercase;margin:0 0 10px">${esc(date)}</div>
  <h1 style="font:600 36px/1.04 ${COND};text-transform:uppercase;letter-spacing:.01em;color:${C.ink};margin:0 0 20px">${esc(subject)}</h1></td></tr>
<tr><td style="padding:0 36px 18px">${mdHtml(body)}</td></tr>
<tr><td style="padding:6px 36px 22px"><table role="presentation" cellpadding="0" cellspacing="0" style="border:1px solid ${C.olive}"><tr>${bar}</tr></table></td></tr>
<tr><td style="background:${C.char};padding:22px 36px;margin-top:18px;font:13px/1.6 ${SANS};color:#c4c6bf">
  <div style="font:700 15px ${COND};letter-spacing:.14em;color:${C.olive};text-transform:uppercase;margin:0 0 8px">TACTX <span style="color:${C.bone}">MW</span></div>
  ${esc(t.why)}<br><a href="${esc(link)}" style="color:${C.olive};text-decoration:underline">${esc(t.unsub)}</a> · <a href="${esc(base)}" style="color:${C.olive};text-decoration:underline">${esc(t.site)}</a>${sig ? `<div style="margin-top:10px;color:#9aa09a;font-size:12px">${esc(sig)}</div>` : ""}</td></tr>
<tr><td style="padding:0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${seg}</tr></table></td></tr>
</table></td></tr></table></body></html>`;
    return { subject, text, html };
  }
  const preview = (n, l) => { const c = compose(n, l, null); return { subject: c.subject, html: c.html, text: c.text }; };
  const headersFor = (sub) => ({ "List-Unsubscribe": `<${apiUnsub(sub)}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" });
  async function test(n, to, l) {
    if (!enabled) throw err("Courrier non configuré (SMTP_HOST et PUBLIC_URL).", 503);
    to = String(to || "").trim(); if (!EMAIL.test(to)) throw err("Adresse invalide.");
    const c = compose(n, l, { id: 0, email: to }); await mail.send({ to, subject: "[TEST] " + c.subject, text: c.text, html: c.html, bulk: true });
  }

  /* ---------- envoi : un fil unique, au rythme NEWSLETTER_PER_MIN (40 par défaut), reprise possible après un arrêt ---------- */
  const running = new Set();
  const delay = () => (env.NEWSLETTER_DELAY_MS != null && env.NEWSLETTER_DELAY_MS !== "" ? +env.NEWSLETTER_DELAY_MS : Math.round(60000 / Math.max(1, +env.NEWSLETTER_PER_MIN || 40)));
  const audience = (n) => db.prepare("SELECT * FROM subscribers WHERE status='active' AND (?='all' OR lang=?) ORDER BY id").all(n.audience, n.audience);
  async function run(id) {
    if (running.has(id)) return; running.add(id);
    try {
      for (;;) {
        const n = get(id); if (!n || n.status !== "sending") break;
        const todo = audience(n).filter((s) => !db.prepare("SELECT 1 FROM newsletter_sends WHERE news_id=? AND sub_id=?").get(id, s.id));   // une ligne par destinataire déjà traité (ok ou échec)
        const next = todo[0]; if (!next) break;
        const c = compose(n, next.lang, next); let st = "ok", e = "";
        try { await mail.send({ to: next.email, subject: c.subject, text: c.text, html: c.html, headers: headersFor(next), bulk: true }); } catch (x) { st = "failed"; e = String(x.message || x).slice(0, 200); log("[tactx-mw] newsletter : échec pour un destinataire : " + e); }
        db.prepare("INSERT OR REPLACE INTO newsletter_sends(news_id,sub_id,status,error,at) VALUES(?,?,?,?,?)").run(id, next.id, st, e, now());
        const t = db.prepare("SELECT SUM(status='ok') ok, SUM(status='failed') failed FROM newsletter_sends WHERE news_id=?").get(id);
        db.prepare("UPDATE newsletters SET ok=?, failed=? WHERE id=?").run(t.ok || 0, t.failed || 0, id);
        if (delay() > 0) await new Promise((r) => setTimeout(r, delay()));
      }
      const n = get(id), t = db.prepare("SELECT SUM(status='ok') ok, SUM(status='failed') failed FROM newsletter_sends WHERE news_id=?").get(id);
      if (n && n.status === "sending") db.prepare("UPDATE newsletters SET status=?, sent_at=?, ok=?, failed=? WHERE id=?").run((t.failed || 0) ? "partial" : "sent", now(), t.ok || 0, t.failed || 0, id);
    } finally { running.delete(id); }
  }
  function send(id) {
    if (!enabled) throw err("Courrier non configuré (SMTP_HOST et PUBLIC_URL).", 503);
    const n = get(id); if (!n) throw err("Introuvable.", 404);
    if (n.status === "sending" && running.has(id)) throw err("Envoi déjà en cours.", 409);
    if (n.status === "sent") throw err("Déjà envoyée.", 409);
    if (running.size) throw err("Un autre envoi est en cours.", 409);
    const total = audience(n).length; if (!total) throw err("Aucun abonné actif pour cette audience.", 409);
    if (n.status === "partial" || n.status === "interrupted") db.prepare("DELETE FROM newsletter_sends WHERE news_id=? AND status='failed'").run(id);   // on réessaie les échecs
    db.prepare("UPDATE newsletters SET status='sending', total=? WHERE id=?").run(total, id);
    run(id).catch((e) => log("[tactx-mw] newsletter : " + e.message)); return { total };
  }
  const detail = (id) => { const n = get(id); if (!n) return null; return { ...n, sending: running.has(id), errors: db.prepare("SELECT s.email, x.error FROM newsletter_sends x JOIN subscribers s ON s.id=x.sub_id WHERE x.news_id=? AND x.status='failed' LIMIT 50").all(id) }; };
  // au démarrage : un envoi resté « en cours » (arrêt du serveur) est marqué interrompu ; l'administrateur peut le reprendre
  db.prepare("UPDATE newsletters SET status='interrupted' WHERE status='sending'").run();

  return { enabled, subscribe, confirm, unsubscribe, forEmail, unsubEmail, counts, subscribers, addMany, removeSub, csv, list, get, save, del, duplicate, preview, test, send, detail, tokenOf, fromToken };
}
module.exports = { createNewsletter, mdHtml, mdText, ILL };
