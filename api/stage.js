/* Veille de stages (page cachée /stage, réservée aux comptes administrateurs).
   Collecte des offres (France Travail, Adzuna, flux RSS, pages web avec données JobPosting), note chaque offre
   (type stage, thème réseaux/télécoms, niveau BAC+3, dates par rapport à la fenêtre voulue), les range dans la base
   intégrée sans doublon, suit les candidatures et envoie un résumé par e-mail via le serveur SMTP configuré.
   Aucune dépendance : fetch et crypto de Node 22. */
const crypto = require("crypto");

/* ---------- réglages par défaut ---------- */
const DEFAULT_QUERIES = ["stage réseaux télécoms", "stage administrateur réseau", "stage technicien réseau", "stage cybersécurité", "stage systèmes et réseaux", "stage infrastructure réseau", "stage BUT R&T", "stage VoIP téléphonie", "stage fibre optique", "stage supervision réseau", "stage devops"];
const DEFAULTS = {
  enabled: false, every_min: 180, to: "",
  start: "2027-03-15", end: "2027-06-11", flex_days: 21,
  queries: DEFAULT_QUERIES, keywords: [], locations: [],
  must_internship: true, exclude_alt: true,
  min_score: 25, notify_min_score: 40, max_per_mail: 30, followup_days: 7, max_age_days: 90,
};
/* Sources prêtes à l'emploi (sans clé). Les adresses de recherche des sites changent : chacune est à vérifier avec « Tester » après l'ajout. */
const PRESETS = [
  { id: "hw-reseaux", name: "HelloWork — stage réseaux télécoms", kind: "html", url: "https://www.hellowork.com/fr-fr/emploi/recherche.html?k=stage+r%C3%A9seaux+t%C3%A9l%C3%A9coms", link_re: "/emplois?/\\d+", follow: true, group: "HelloWork" },
  { id: "hw-admin", name: "HelloWork — stage administrateur systèmes et réseaux", kind: "html", url: "https://www.hellowork.com/fr-fr/emploi/recherche.html?k=stage+administrateur+syst%C3%A8mes+r%C3%A9seaux", link_re: "/emplois?/\\d+", follow: true, group: "HelloWork" },
  { id: "hw-cyber", name: "HelloWork — stage cybersécurité", kind: "html", url: "https://www.hellowork.com/fr-fr/emploi/recherche.html?k=stage+cybers%C3%A9curit%C3%A9", link_re: "/emplois?/\\d+", follow: true, group: "HelloWork" },
  { id: "hw-tech", name: "HelloWork — stage technicien réseau", kind: "html", url: "https://www.hellowork.com/fr-fr/emploi/recherche.html?k=stage+technicien+r%C3%A9seau", link_re: "/emplois?/\\d+", follow: true, group: "HelloWork" },
  { id: "pass", name: "PASS — Place de l'apprentissage et des stages (fonction publique)", kind: "html", url: "https://www.pass.fonction-publique.gouv.fr/", link_re: "", follow: true, group: "Public", note: "Ouvrez le site, filtrez « Stage » + votre domaine, copiez l'adresse de la liste obtenue et remplacez celle-ci." },
  { id: "safran", name: "Safran — offres (défense / aéronautique)", kind: "html", url: "https://www.safran-group.com/fr/offres", link_re: "/fr/offres/", follow: true, group: "Défense" },
  { id: "aerocontact", name: "Aerocontact — stages aéronautique et défense", kind: "html", url: "https://www.aerocontact.com/stage-aeronautique/offres-stage-aeronautique.php", link_re: "", follow: true, assume_stage: true, group: "Défense" },
];
const STATUSES = ["new", "seen", "interested", "applied", "interview", "offer", "rejected", "ignored"];
const SRC_KINDS = ["francetravail", "adzuna", "rss", "html"];

/* ---------- texte ---------- */
const norm = (s) => String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", eacute: "é", egrave: "è", ecirc: "ê", agrave: "à", acirc: "â", ccedil: "ç", ocirc: "ô", ucirc: "û", icirc: "î", euro: "€", rsquo: "’", lsquo: "‘", hellip: "…", ndash: "–", mdash: "—" };
const decode = (s) => String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => { if (e[0] === "#") { const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : +e.slice(1); try { return String.fromCodePoint(n); } catch { return ""; } } return NAMED[e.toLowerCase()] ?? m; });
const stripTags = (h) => decode(String(h == null ? "" : h).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<(br|\/p|\/li|\/div|\/h\d|\/tr)\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " ")).replace(/[ \t\r\f\v]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
const err = (m, code = 400) => Object.assign(new Error(m), { code });

/* ---------- dates : « 15 mars 2027 », « mars à juin 2027 », « 10/05/2027 », « 12 semaines » ---------- */
const MONTHS = { janvier: 1, janv: 1, fevrier: 2, fevr: 2, mars: 3, avril: 4, avr: 4, mai: 5, juin: 6, juillet: 7, juil: 7, aout: 8, septembre: 9, sept: 9, octobre: 10, oct: 10, novembre: 11, nov: 11, decembre: 12, dec: 12 };
const MN = "janvier|janv|fevrier|fevr|mars|avril|avr|mai|juin|juillet|juil|aout|septembre|sept|octobre|oct|novembre|nov|decembre|dec";
const utc = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
function parseDates(text, refYear) {
  const t = norm(text), out = [], used = [];
  let m; const re1 = /\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}|\d{2})\b/g;
  while ((m = re1.exec(t))) { let y = +m[3]; if (y < 100) y += 2000; const mo = +m[2], d = +m[1]; if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) { out.push({ date: utc(y, mo, d), exact: true, at: m.index }); used.push([m.index, m.index + m[0].length]); } }
  const re2 = new RegExp(`(?:\\b(\\d{1,2})(?:er)?\\s+)?\\b(${MN})\\b\\.?(?:\\s+(20\\d\\d))?`, "g"), hits = [];
  while ((m = re2.exec(t))) { if (used.some(([a, b]) => m.index >= a && m.index < b)) continue; hits.push({ day: m[1] ? +m[1] : 0, mo: MONTHS[m[2]], y: m[3] ? +m[3] : 0, at: m.index, end: m.index + m[0].length }); }
  for (let i = 0; i < hits.length; i++) {              // année absente : celle citée juste après (« mars à juin 2027 »), sinon juste avant, sinon l'année de référence
    const h = hits[i]; if (h.y) continue;
    const nx = hits.slice(i + 1).find((o) => o.y && o.at - h.end < 40), pv = hits.slice(0, i).reverse().find((o) => o.y && h.at - o.end < 40);
    h.y = nx ? nx.y : pv ? pv.y : refYear;
    if (nx && h.mo > nx.mo) h.y = nx.y - 1;           // « novembre à février 2027 »
  }
  for (const h of hits) out.push({ date: utc(h.y, h.mo, h.day || 15), exact: !!h.day, at: h.at });
  const dur = []; const re3 = /\b(\d{1,2})(?:\s*(?:a|à|-|ou|et)\s*(\d{1,2}))?\s*(semaines?|mois)\b/g;
  while ((m = re3.exec(t))) { const mul = m[3].startsWith("mois") ? 4.3 : 1, a = +m[1] * mul, b = (m[2] ? +m[2] : +m[1]) * mul; if (b > 0 && b <= 60) dur.push({ min: a, max: b }); }
  return { dates: out.filter((d) => !isNaN(d.date)), durations: dur };
}
const DAY = 864e5, fmtMY = (d) => d.toLocaleDateString("fr-FR", { month: "short", year: "numeric", timeZone: "UTC" });
function checkDates(text, cfg, now) {
  const lo = new Date(Date.parse(cfg.start) - cfg.flex_days * DAY), hi = new Date(Date.parse(cfg.end) + cfg.flex_days * DAY), wide = 60 * DAY;
  const { dates, durations } = parseDates(text, new Date(Date.parse(cfg.start)).getUTCFullYear());
  const fut = dates.filter((d) => d.date.getTime() >= now.getTime() - DAY);   // une date déjà passée (publication, candidature) ne décrit pas la période du stage
  const inW = fut.filter((d) => d.date >= lo && d.date <= hi), far = fut.filter((d) => d.date.getTime() < lo.getTime() - wide || d.date.getTime() > hi.getTime() + wide);
  const durOk = durations.some((d) => d.max >= 7 && d.min <= 18), durBad = durations.length > 0 && !durOk;
  if (inW.length && far.length <= inW.length) { const ds = inW.map((d) => d.date).sort((a, b) => a - b); return { ok: 1, info: "Dates compatibles : " + fmtMY(ds[0]) + (fmtMY(ds[0]) !== fmtMY(ds[ds.length - 1]) ? " → " + fmtMY(ds[ds.length - 1]) : "") + (durOk ? " (durée adaptée)" : "") }; }
  if (fut.length && far.length === fut.length) { const ds = fut.map((d) => d.date).sort((a, b) => a - b); return { ok: -1, info: "Période hors fenêtre : " + fmtMY(ds[0]) + (fmtMY(ds[0]) !== fmtMY(ds[ds.length - 1]) ? " → " + fmtMY(ds[ds.length - 1]) : "") }; }
  if (fut.length) return { ok: 0, info: "Dates à vérifier" };
  if (durOk) return { ok: 0, info: "Durée compatible, dates non précisées" };
  if (durBad) return { ok: 0, info: "Durée atypique, dates non précisées" };
  return { ok: 0, info: "Dates non précisées" };
}

/* ---------- note d'une offre ---------- */
const TOPICS = ["reseau", "reseaux", "telecom", "telecommunications?", "cyber ?securite", "securite (?:informatique|des systemes|reseau)", "systemes? (?:et|&) reseaux", "administrateur (?:systemes?|reseaux?)", "infrastructures?", "cloud", "devops", "voip", "telephonie", "fibre", "ftth", "5g", "4g", "lte", "wifi", "wi-fi", "routage", "routeurs?", "switch", "cisco", "juniper", "fortinet", "palo alto", "vpn", "firewall", "pare-?feu", "soc\\b", "linux", "supervision", "zabbix", "nagios", "ansible", "docker", "virtualisation", "vmware", "proxmox", "iot", "radio", "antennes?", "sd-?wan", "bgp", "ospf", "vlan", "dns", "dhcp", "windows server", "active directory", "ipv6", "mpls", "sip\\b", "asterisk", "helpdesk|support (?:n[123]|technique)", "technicien", "r ?& ?t\\b"];
const TOPIC_RES = TOPICS.map((t) => new RegExp("\\b(?:" + t + ")", "i"));
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function evaluate(it, cfg, now = new Date()) {
  const title = norm(it.title), desc = norm(it.description), all = title + " " + desc, contract = norm(it.contract || ""), why = [];
  const stageT = /\b(stage|stages|stagiaire|internship|intern)\b/.test(title) || /\b(stage|stagiaire|internship)\b/.test(contract), stageD = /\b(stage|stagiaire|internship)\b/.test(desc);
  const res = (extra) => ({ score: 0, ok: 0, info: "", reasons: why, reject: "", ...extra });
  if (/\b(alternance|alternant|apprentissage|apprenti|professionnalisation)\b/.test(title) && !stageT) return res({ reject: "alternance" });
  if (/^(cdi|cdd|interim|mis|sai|lib|ccd)\b/.test(contract) && !stageT && !stageD) return res({ reject: "contrat " + contract });
  if (cfg.must_internship && !stageT && !stageD) return res({ reject: "pas un stage" });
  let s = 0;
  if (stageT) { s += 30; why.push("stage (titre) +30"); } else if (stageD) { s += 12; why.push("stage (texte) +12"); }
  if (cfg.exclude_alt && /\b(alternance|apprentissage|contrat (?:de )?professionnalisation)\b/.test(title)) { s -= 15; why.push("alternance (titre) −15"); }
  else if (cfg.exclude_alt && /\b(alternance|apprentissage)\b/.test(desc)) { s -= 6; why.push("alternance (texte) −6"); }
  let tp = 0; const hit = [];
  TOPIC_RES.forEach((r, i) => { const inT = r.test(title), inD = !inT && r.test(desc); if (inT || inD) { tp += inT ? 6 : 3; hit.push(TOPICS[i].replace(/[\\?()|:\[\]]/g, "").slice(0, 14)); } });
  if (tp) { tp = Math.min(40, tp); s += tp; why.push("thème " + hit.slice(0, 5).join(", ") + " +" + tp); }
  let kw = 0; for (const k of cfg.keywords || []) { const n = norm(k); if (n && new RegExp("\\b" + reEsc(n)).test(all)) kw += 8; }
  if (kw) { kw = Math.min(24, kw); s += kw; why.push("vos mots-clés +" + kw); }
  const l3 = /\b(bac ?\+? ?3|licence|but ?3|but r ?& ?t|but ?(?:reseaux|rt)|bachelor|3e annee|3eme annee|troisieme annee|bac ?\+ ?2 ?(?:a|\/|-|ou) ?\+? ?3|niveau 6)\b/.test(all) || /\bbut\b/.test(title);
  if (l3) { s += 12; why.push("niveau BAC+3 / BUT +12"); }
  else if (/\b(bac ?\+ ?[45]|master|ingenieur|m[12]\b|5e annee|4e annee|niveau 7)\b/.test(all)) { s -= 25; why.push("niveau BAC+4/5 −25"); }
  const d = checkDates(it.title + " . " + it.description, cfg, now);
  if (d.ok === 1) { s += 20; why.push("dates compatibles +20"); } else if (d.ok === -1) { s -= 30; why.push("hors période −30"); }
  const loc = norm((it.location || "") + " " + desc.slice(0, 600)); const locs = (cfg.locations || []).map(norm).filter(Boolean);
  if (locs.length) { if (locs.some((x) => loc.includes(x))) { s += 8; why.push("lieu souhaité +8"); } else if (it.location) { s -= 4; why.push("lieu hors liste −4"); } }
  return res({ score: Math.max(0, Math.min(100, Math.round(s))), ok: d.ok, info: d.info });
}

/* ---------- lecture des pages et des flux ---------- */
function* walk(o, depth = 0) { if (!o || typeof o !== "object" || depth > 6) return; if (Array.isArray(o)) { for (const x of o) yield* walk(x, depth + 1); return; } yield o; for (const k of Object.keys(o)) if (typeof o[k] === "object") yield* walk(o[k], depth + 1); }
function extractJobPostings(html, pageUrl) {
  const out = [], re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi; let m;
  while ((m = re.exec(html))) { let j; try { j = JSON.parse(decode(m[1]).trim()); } catch { try { j = JSON.parse(m[1].trim()); } catch { continue; } }
    for (const o of walk(j)) { const ty = [].concat(o["@type"] || []); if (!ty.includes("JobPosting")) continue;
      const org = o.hiringOrganization, loc = [].concat(o.jobLocation || [])[0], ad = loc && loc.address, url = typeof o.url === "string" ? o.url : pageUrl;
      out.push({ title: stripTags(o.title || ""), description: stripTags(o.description || ""), company: stripTags(org && (org.name || org) || ""), location: typeof ad === "string" ? ad : ad ? [ad.addressLocality, ad.postalCode, ad.addressRegion].filter(Boolean).join(" ") : "", url: absUrl(url, pageUrl), published_at: o.datePosted || "", contract: [].concat(o.employmentType || []).join(" ") }); } }
  return out;
}
function absUrl(u, base) { try { const x = new URL(String(u), base); if (!/^https?:$/.test(x.protocol)) return ""; x.hash = ""; return x.href; } catch { return ""; } }
function extractLinks(html, pageUrl, linkRe) {
  const out = [], re = /<a\s[^>]*?href=["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi; let m; const seen = new Set(); let lr = null; if (linkRe) { try { lr = new RegExp(linkRe, "i"); } catch { lr = null; } }
  while ((m = re.exec(html))) { const text = stripTags(m[2]).replace(/\s+/g, " ").trim(), url = absUrl(decode(m[1]), pageUrl); if (!url || seen.has(url) || text.length < (lr ? 6 : 8) || text.length > 220) continue;
    if (lr ? !lr.test(url) : !/\b(stage|stagiaire|internship)\b/i.test(norm(text))) continue;   // avec un motif d'adresse : tous les liens d'offres, même sans le mot « stage » dans le texte
    seen.add(url); out.push({ title: text, url }); if (out.length >= 200) break; }
  return out;
}
function parseFeed(xml, baseUrl) {
  const out = [], blocks = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) || [];
  const tag = (b, t) => { const m = b.match(new RegExp("<" + t + "(?:\\s[^>]*)?>([\\s\\S]*?)<\\/" + t + ">", "i")); return m ? stripTags(m[1]) : ""; };
  for (const b of blocks) { let link = tag(b, "link"); if (!link) { const m = b.match(/<link[^>]+href=["']([^"']+)["'][^>]*>/i); link = m ? decode(m[1]) : ""; }
    out.push({ title: tag(b, "title"), description: tag(b, "description") || tag(b, "summary") || tag(b, "content"), url: absUrl(link || tag(b, "guid"), baseUrl), company: tag(b, "author") || tag(b, "dc:creator"), location: "", published_at: tag(b, "pubDate") || tag(b, "updated") || tag(b, "published"), contract: "" }); }
  return out.filter((x) => x.title && x.url);
}
const canon = (u) => { try { const x = new URL(u); x.hash = ""; for (const k of [...x.searchParams.keys()]) if (/^(utm_|fbclid|gclid|ref$|source$|trk)/i.test(k)) x.searchParams.delete(k); x.hostname = x.hostname.toLowerCase(); return x.href.replace(/\/$/, ""); } catch { return String(u); } };
const sha = (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 24);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const isPrivateHost = (h) => { h = h.replace(/^\[|\]$/g, "").toLowerCase(); if (!h.includes(".") && !h.includes(":")) return true; if (/(^|\.)(localhost|local|internal|lan|home|corp)$/.test(h)) return true; const v4 = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/); if (v4) { const [a, b] = [+v4[1], +v4[2]]; return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224; } return h.includes(":") && /^(::1?$|f[cd]|fe[89ab])/.test(h); };

/* ---------- module ---------- */
function createStage({ db, get, set, mail = { enabled: false }, base = "", log = console.log, env = process.env, auto = true, fetchImpl, defaultTo = "", now = () => new Date() } = {}) {
  db.exec(`CREATE TABLE IF NOT EXISTS stage_sources (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, name TEXT NOT NULL, url TEXT NOT NULL DEFAULT '', enabled INTEGER NOT NULL DEFAULT 1, follow INTEGER NOT NULL DEFAULT 1, link_re TEXT NOT NULL DEFAULT '', assume_stage INTEGER NOT NULL DEFAULT 0, pages INTEGER NOT NULL DEFAULT 1, last_run TEXT, last_status TEXT NOT NULL DEFAULT '', last_count INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS stage_offers (id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL UNIQUE, fp TEXT NOT NULL, source_id INTEGER, source TEXT NOT NULL DEFAULT '', title TEXT NOT NULL, company TEXT NOT NULL DEFAULT '', location TEXT NOT NULL DEFAULT '', url TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '', published_at TEXT NOT NULL DEFAULT '', found_at TEXT NOT NULL, seen_at TEXT NOT NULL,
      score INTEGER NOT NULL DEFAULT 0, dates_ok INTEGER NOT NULL DEFAULT 0, dates_info TEXT NOT NULL DEFAULT '', reasons TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'new', notes TEXT NOT NULL DEFAULT '', manual INTEGER NOT NULL DEFAULT 0, emailed INTEGER NOT NULL DEFAULT 0, applied_at TEXT, followup_sent INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS stage_offers_fp ON stage_offers(fp); CREATE INDEX IF NOT EXISTS stage_offers_st ON stage_offers(status, score);
    CREATE TABLE IF NOT EXISTS stage_runs (id INTEGER PRIMARY KEY AUTOINCREMENT, trigger TEXT NOT NULL, started_at TEXT NOT NULL, finished_at TEXT, found INTEGER NOT NULL DEFAULT 0, kept INTEGER NOT NULL DEFAULT 0, added INTEGER NOT NULL DEFAULT 0, mailed INTEGER NOT NULL DEFAULT 0, error TEXT NOT NULL DEFAULT '', detail TEXT NOT NULL DEFAULT '');`);
  { const cols = db.prepare("PRAGMA table_info(stage_sources)").all().map((c) => c.name); for (const [c, d] of [["link_re", "TEXT NOT NULL DEFAULT ''"], ["assume_stage", "INTEGER NOT NULL DEFAULT 0"], ["pages", "INTEGER NOT NULL DEFAULT 1"]]) if (!cols.includes(c)) db.exec(`ALTER TABLE stage_sources ADD COLUMN ${c} ${d}`); }
  const iso = () => now().toISOString(), doFetch = (...a) => (fetchImpl || fetch)(...a), allowPrivate = /^(1|true)$/i.test(env.STAGE_ALLOW_PRIVATE || ""), DELAY = env.STAGE_DELAY_MS === undefined ? 800 : +env.STAGE_DELAY_MS;
  const UA = `TACTX-Stage/1.0 (veille personnelle${base ? "; +" + base : ""})`;
  let running = false, progress = "", timer = null, lastHost = new Map(), robots = new Map();

  /* réglages */
  const getCfg = () => { let c = {}; try { c = JSON.parse(get("stage:cfg") || "{}"); } catch { /* valeurs par défaut */ } const r = { ...DEFAULTS, ...c }; if (!r.to) r.to = String(env.STAGE_TO || defaultTo || ""); return r; };
  const list = (v, n = 40, l = 80) => [].concat(Array.isArray(v) ? v : String(v || "").split(/\n|;/)).map((x) => String(x).trim().slice(0, l)).filter(Boolean).slice(0, n);
  function setCfg(b) {
    const c = getCfg(), n = { ...c }, int = (v, lo, hi, d) => { v = Math.round(+v); return isNaN(v) ? d : Math.max(lo, Math.min(hi, v)); };
    if ("enabled" in b) n.enabled = !!b.enabled; if ("must_internship" in b) n.must_internship = !!b.must_internship; if ("exclude_alt" in b) n.exclude_alt = !!b.exclude_alt;
    for (const k of ["start", "end"]) if (k in b) { if (!/^\d{4}-\d{2}-\d{2}$/.test(b[k]) || isNaN(Date.parse(b[k]))) throw err("Date invalide (format AAAA-MM-JJ)."); n[k] = b[k]; }
    if (Date.parse(n.end) < Date.parse(n.start)) throw err("La date de fin précède la date de début.");
    if ("flex_days" in b) n.flex_days = int(b.flex_days, 0, 120, c.flex_days); if ("every_min" in b) n.every_min = int(b.every_min, 30, 1440, c.every_min);
    if ("min_score" in b) n.min_score = int(b.min_score, 0, 100, c.min_score); if ("notify_min_score" in b) n.notify_min_score = int(b.notify_min_score, 0, 100, c.notify_min_score);
    if ("max_per_mail" in b) n.max_per_mail = int(b.max_per_mail, 1, 100, c.max_per_mail); if ("followup_days" in b) n.followup_days = int(b.followup_days, 1, 60, c.followup_days); if ("max_age_days" in b) n.max_age_days = int(b.max_age_days, 7, 365, c.max_age_days);
    for (const k of ["queries", "keywords", "locations"]) if (k in b) n[k] = list(b[k]);
    if ("to" in b) { const t = list(String(b.to).replace(/,/g, "\n"), 5, 200); if (t.some((x) => !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(x))) throw err("Adresse e-mail destinataire invalide."); n.to = t.join(", "); }
    if (n.enabled && !n.to) throw err("Indiquez au moins une adresse e-mail destinataire avant d'activer la veille.");
    set("stage:cfg", JSON.stringify(n)); return getCfg();
  }

  /* sources */
  const row = (r) => ({ ...r, enabled: !!r.enabled, follow: !!r.follow, assume_stage: !!r.assume_stage });
  const sources = () => db.prepare("SELECT * FROM stage_sources ORDER BY id").all().map(row);
  const creds = () => ({ francetravail: !!(env.FRANCETRAVAIL_ID && env.FRANCETRAVAIL_SECRET), adzuna: !!(env.ADZUNA_ID && env.ADZUNA_KEY) });
  function seedSources() {
    if (get("stage:seeded")) return; const ins = db.prepare("INSERT INTO stage_sources(kind,name,url,enabled,follow,created_at) VALUES(?,?,?,?,?,?)"), c = creds();
    ins.run("francetravail", "France Travail (API officielle)", "", c.francetravail ? 1 : 0, 0, iso()); ins.run("adzuna", "Adzuna (agrégateur)", "", c.adzuna ? 1 : 0, 0, iso()); set("stage:seeded", "1");
  }
  const extra = (b, o = {}) => {
    const lr = "link_re" in b ? String(b.link_re || "").trim().slice(0, 160) : o.link_re || ""; if (lr) { try { new RegExp(lr); } catch { throw err("Motif d'adresse des offres invalide (expression régulière)."); } }
    const pg = "pages" in b ? Math.max(1, Math.min(5, Math.round(+b.pages) || 1)) : o.pages || 1, as = "assume_stage" in b ? (b.assume_stage ? 1 : 0) : o.assume_stage ? 1 : 0; return { lr, pg, as };
  };
  function addSource(b) {
    const kind = String(b.kind || ""), name = String(b.name || "").trim().slice(0, 80), url = String(b.url || "").trim().slice(0, 600);
    if (!SRC_KINDS.includes(kind) || kind === "francetravail" || kind === "adzuna") throw err("Type de source invalide (rss ou html).");
    if (!name) throw err("Donnez un nom à la source."); if (!/^https?:\/\/[^\s]+$/i.test(url)) throw err("Adresse (URL http/https) invalide.");
    const x = extra(b), r = db.prepare("INSERT INTO stage_sources(kind,name,url,enabled,follow,link_re,assume_stage,pages,created_at) VALUES(?,?,?,1,?,?,?,?,?)").run(kind, name, url, b.follow === false ? 0 : 1, x.lr, x.as, x.pg, iso()); return row(db.prepare("SELECT * FROM stage_sources WHERE id=?").get(Number(r.lastInsertRowid)));
  }
  function updSource(id, b) {
    const s = db.prepare("SELECT * FROM stage_sources WHERE id=?").get(id); if (!s) return null;
    const en = "enabled" in b ? (b.enabled ? 1 : 0) : s.enabled, fo = "follow" in b ? (b.follow ? 1 : 0) : s.follow, name = b.name ? String(b.name).trim().slice(0, 80) : s.name, url = s.kind === "rss" || s.kind === "html" ? (b.url ? String(b.url).trim().slice(0, 600) : s.url) : "", x = extra(b, s);
    if (url && s.url !== url && !/^https?:\/\/[^\s]+$/i.test(url)) throw err("Adresse invalide.");
    db.prepare("UPDATE stage_sources SET enabled=?, follow=?, name=?, url=?, link_re=?, assume_stage=?, pages=? WHERE id=?").run(en, fo, name, url, x.lr, x.as, x.pg, id); return row(db.prepare("SELECT * FROM stage_sources WHERE id=?").get(id));
  }

  /* HTTP poli : liste d'adresses publiques seulement, robots.txt, pause entre requêtes au même site, taille et durée bornées */
  async function http(url, { headers = {}, method = "GET", body, timeout = 15000, max = 2.5e6, checkRobots = false } = {}) {
    let cur = url;
    for (let hop = 0; hop < 5; hop++) {
      const u = new URL(cur); if (!/^https?:$/.test(u.protocol)) throw err("Adresse non autorisée.");
      if (!allowPrivate && isPrivateHost(u.hostname)) throw err("Adresse privée refusée : " + u.hostname);
      if (checkRobots && !(await robotsOk(u))) throw err("Exclu par le robots.txt du site : " + u.hostname);
      const wait = (lastHost.get(u.host) || 0) + DELAY - Date.now(); if (wait > 0) await sleep(wait); lastHost.set(u.host, Date.now());
      const r = await doFetch(cur, { method, body, redirect: "manual", signal: AbortSignal.timeout(timeout), headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml,application/xml,application/json;q=0.9,*/*;q=0.5", "accept-language": "fr-FR,fr;q=0.9", ...headers } });
      if (r.status >= 300 && r.status < 400 && r.headers.get("location")) { cur = new URL(r.headers.get("location"), cur).href; continue; }
      if (!r.ok) throw err("HTTP " + r.status + " (" + u.hostname + ")", 502);
      const buf = Buffer.from(await r.arrayBuffer()); if (buf.length > max) throw err("Réponse trop volumineuse.", 502);
      return { text: buf.toString("utf8"), url: cur, type: String(r.headers.get("content-type") || "") };
    }
    throw err("Trop de redirections.", 502);
  }
  async function robotsOk(u) {
    let rules = robots.get(u.origin);
    if (!rules) { rules = []; try { const r = await doFetch(u.origin + "/robots.txt", { signal: AbortSignal.timeout(8000), headers: { "user-agent": UA }, redirect: "follow" }); if (r.ok) { let on = false; for (const l of (await r.text()).split(/\r?\n/)) { const m = l.match(/^\s*([A-Za-z-]+)\s*:\s*(.*?)\s*(?:#.*)?$/); if (!m) continue; const k = m[1].toLowerCase(); if (k === "user-agent") on = m[2] === "*" || /tactx/i.test(m[2]); else if (on && k === "disallow" && m[2]) rules.push(m[2]); else if (on && k === "allow" && m[2]) rules = rules.filter((x) => x !== m[2]); } } } catch { /* pas de robots.txt lisible : autorisé */ } robots.set(u.origin, rules); }
    return !rules.some((p) => (u.pathname + u.search).startsWith(p.replace(/\*$/, "")) && !p.includes("*"));
  }

  /* collecte par type de source ; chaque fonction renvoie des offres {title,company,location,url,description,published_at,contract} */
  const ftCache = { tok: "", exp: 0 };
  async function ftToken() {
    if (ftCache.tok && ftCache.exp > Date.now() + 30e3) return ftCache.tok;
    const r = await http(env.FRANCETRAVAIL_TOKEN_URL || "https://entreprise.francetravail.fr/connexion/oauth2/access_token?realm=%2Fpartenaire", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "client_credentials", client_id: env.FRANCETRAVAIL_ID, client_secret: env.FRANCETRAVAIL_SECRET, scope: "api_offresdemploiv2 o2dsoffre" }).toString() });
    const j = JSON.parse(r.text); if (!j.access_token) throw err("France Travail : jeton refusé."); ftCache.tok = j.access_token; ftCache.exp = Date.now() + (+j.expires_in || 1400) * 1000; return j.access_token;
  }
  async function collectFT(cfg) {
    if (!creds().francetravail) throw err("FRANCETRAVAIL_ID / FRANCETRAVAIL_SECRET non définis dans .env.");
    const tok = await ftToken(), out = [], since = new Date(now().getTime() - cfg.max_age_days * DAY).toISOString().replace(/\.\d+Z$/, "Z");
    for (const q of cfg.queries) {
      const u = (env.FRANCETRAVAIL_API || "https://api.francetravail.io/partenaire/offresdemploi/v2/offres/search") + "?" + new URLSearchParams({ motsCles: q, range: "0-149", sort: "1", minCreationDate: since });
      const r = await http(u, { headers: { authorization: "Bearer " + tok, accept: "application/json" } }); if (!r.text.trim()) continue;
      for (const o of JSON.parse(r.text).resultats || []) out.push({ title: String(o.intitule || ""), description: String(o.description || ""), company: String((o.entreprise && o.entreprise.nom) || ""), location: String((o.lieuTravail && o.lieuTravail.libelle) || ""), url: (o.origineOffre && o.origineOffre.urlOrigine) || "https://candidat.francetravail.fr/offres/recherche/detail/" + o.id, published_at: String(o.dateCreation || ""), contract: String(o.typeContrat || "") + " " + String(o.typeContratLibelle || "") });
    }
    return out;
  }
  async function collectAdzuna(cfg) {
    if (!creds().adzuna) throw err("ADZUNA_ID / ADZUNA_KEY non définis dans .env."); const out = [];
    for (const q of cfg.queries) for (const page of [1, 2]) {
      const u = (env.ADZUNA_API || "https://api.adzuna.com/v1/api/jobs/fr/search/") + page + "?" + new URLSearchParams({ app_id: env.ADZUNA_ID, app_key: env.ADZUNA_KEY, what: q, results_per_page: "50", sort_by: "date", max_days_old: String(cfg.max_age_days), "content-type": "application/json" });
      const j = JSON.parse((await http(u, { headers: { accept: "application/json" } })).text), rs = j.results || [];
      for (const o of rs) out.push({ title: String(o.title || ""), description: String(o.description || ""), company: String((o.company && o.company.display_name) || ""), location: String((o.location && o.location.display_name) || ""), url: String(o.redirect_url || ""), published_at: String(o.created || ""), contract: String(o.contract_type || o.contract_time || "") });
      if (rs.length < 50) break;
    }
    return out;
  }
  async function collectFeed(src) { const r = await http(src.url); return parseFeed(r.text, r.url); }
  async function collectHtml(src, cfg, budget = 12) {
    const items = [], have = new Set(), tag = (it) => (src.assume_stage ? { ...it, contract: ((it.contract || "") + " stage").trim() } : it);   // page déjà filtrée sur les stages : on le suppose
    const pageUrls = src.url.includes("{page}") ? Array.from({ length: Math.max(1, src.pages || 1) }, (_, i) => src.url.replace("{page}", String(i + 1))) : [src.url];
    for (const pu of pageUrls) {
      const r = await http(pu, { checkRobots: true }), host = new URL(r.url).host;
      for (const it of extractJobPostings(r.text, r.url)) if (!have.has(canon(it.url))) { have.add(canon(it.url)); items.push(tag(it)); }
      if (items.length && !src.follow && !src.link_re) continue;
      for (const l of extractLinks(r.text, r.url, src.link_re)) {
        if (have.has(canon(l.url))) continue; have.add(canon(l.url)); const known = db.prepare("SELECT 1 FROM stage_offers WHERE uid=?").get(sha(src.kind + "|" + canon(l.url)));
        let it = { title: l.title, url: l.url, description: "", company: "", location: "", published_at: "", contract: "" };
        if (!known && src.follow && budget > 0 && new URL(l.url).host === host) { budget--; try { const d = await http(l.url, { checkRobots: true, max: 1.5e6 }); const jp = extractJobPostings(d.text, d.url); it = jp.length ? { ...jp[0], url: l.url, title: jp[0].title || l.title } : { ...it, description: stripTags(d.text).slice(0, 5000) }; } catch (e) { it.description = ""; } }
        items.push(tag(it));
      }
    }
    return items.slice(0, 400);
  }
  const collect = (src, cfg) => src.kind === "francetravail" ? collectFT(cfg) : src.kind === "adzuna" ? collectAdzuna(cfg) : src.kind === "rss" ? collectFeed(src) : collectHtml(src, cfg);

  /* enregistrement */
  const keyOf = (src, it) => ({ uid: sha(src.kind + "|" + canon(it.url || it.title + it.company)), fp: sha(norm(it.title).replace(/\s*\(?[hf]\/[fh]\)?\s*/g, " ").trim() + "|" + norm(it.company)) });
  function ingest(src, it, cfg, { manual = false, force = false } = {}) {
    it.title = String(it.title || "").replace(/\s+/g, " ").trim().slice(0, 240); if (!it.title || (!it.url && !manual)) return "drop";
    const ev = evaluate(it, cfg, now()); if (!force && (ev.reject || ev.score < cfg.min_score)) return "drop";
    const { uid, fp } = keyOf(src, it), ex = db.prepare("SELECT id,status FROM stage_offers WHERE uid=? OR (fp=? AND ?<>'')").get(uid, fp, norm(it.company));
    if (ex) { db.prepare("UPDATE stage_offers SET seen_at=?" + (ex.status === "new" ? ",score=?,dates_ok=?,dates_info=?,reasons=?" : "") + " WHERE id=?").run(...[iso(), ...(ex.status === "new" ? [ev.score, ev.ok, ev.info, ev.reasons.join(" · ")] : []), ex.id]); return "old"; }
    db.prepare("INSERT INTO stage_offers(uid,fp,source_id,source,title,company,location,url,description,published_at,found_at,seen_at,score,dates_ok,dates_info,reasons,status,manual) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
      .run(uid, fp, src.id || null, src.name, it.title, String(it.company || "").slice(0, 160), String(it.location || "").slice(0, 160), String(it.url || "").slice(0, 800), String(it.description || "").slice(0, 6000), String(it.published_at || "").slice(0, 40), iso(), iso(), ev.score, ev.ok, ev.info, ev.reasons.join(" · "), manual ? "interested" : "new", manual ? 1 : 0);
    return "new";
  }

  /* exécution */
  async function runNow(trigger = "manual") {
    if (running) throw err("Une veille est déjà en cours.", 409);
    running = true; robots = new Map(); lastHost = new Map(); const cfg = getCfg(), t0 = iso(); let found = 0, kept = 0, added = 0, mailed = 0; const errs = [], detail = [];
    const runId = Number(db.prepare("INSERT INTO stage_runs(trigger,started_at) VALUES(?,?)").run(trigger, t0).lastInsertRowid);
    try {
      const act = sources().filter((s) => s.enabled);
      if (!act.length) errs.push("Aucune source active : activez France Travail ou Adzuna (clés dans .env) ou ajoutez une page / un flux.");
      for (const s of act) {
        progress = s.name; let n = 0, k = 0, a = 0;
        try { const items = await collect(s, cfg); n = items.length; for (const it of items) { const r = ingest(s, it, cfg); if (r !== "drop") k++; if (r === "new") a++; } db.prepare("UPDATE stage_sources SET last_run=?, last_status='ok', last_count=? WHERE id=?").run(iso(), n, s.id); }
        catch (e) { const m = String(e.message || e).slice(0, 200); errs.push(s.name + " : " + m); db.prepare("UPDATE stage_sources SET last_run=?, last_status=?, last_count=0 WHERE id=?").run(iso(), "erreur : " + m, s.id); }
        found += n; kept += k; added += a; detail.push({ source: s.name, found: n, kept: k, added: a });
      }
      db.prepare("DELETE FROM stage_offers WHERE status IN ('new','ignored','seen') AND manual=0 AND seen_at < ?").run(new Date(now().getTime() - 240 * DAY).toISOString());
      progress = "e-mail"; try { mailed = await notify(cfg); } catch (e) { errs.push("E-mail : " + String(e.message).slice(0, 160)); }
      const bad = errs.filter((x) => !x.startsWith("Aucune") && !x.startsWith("E-mail")).length; const fails = bad && bad === act.length ? (+get("stage:fails") || 0) + 1 : 0; set("stage:fails", fails);
      if (fails === 3 && mail.enabled && cfg.to) mail.trySend({ to: cfg.to.split(",")[0].trim(), subject: "[Stage R&T] La veille ne fonctionne plus", text: "Les trois dernières veilles ont échoué sur toutes les sources :\n\n" + errs.join("\n") + "\n\nVérifiez " + base + "/stage/ (onglet Journal).\n" });
    } catch (e) { errs.push(String(e.message).slice(0, 200)); }
    finally { running = false; progress = ""; set("stage:last_run", String(now().getTime())); db.prepare("UPDATE stage_runs SET finished_at=?, found=?, kept=?, added=?, mailed=?, error=?, detail=? WHERE id=?").run(iso(), found, kept, added, mailed, errs.join(" | ").slice(0, 600), JSON.stringify(detail), runId); db.prepare("DELETE FROM stage_runs WHERE id NOT IN (SELECT id FROM stage_runs ORDER BY id DESC LIMIT 200)").run(); }
    return db.prepare("SELECT * FROM stage_runs WHERE id=?").get(runId);
  }

  /* e-mail récapitulatif (charte TACTX) */
  const C = { char: "#151819", ink: "#1b2022", olive: "#a9b36c", deep: "#5c6b2b", amber: "#e08a2b", bone: "#ebe8de", paper: "#f4f2e9", card: "#fbfaf5", line: "#cdcabc" };
  const COND = "'Barlow Condensed','Arial Narrow',Arial,sans-serif", MONO = "'IBM Plex Mono',Consolas,'Courier New',monospace", SANS = "Arial,Helvetica,sans-serif";
  const tone = (s) => (s >= 70 ? [C.deep, "TRÈS PERTINENT"] : s >= 45 ? [C.amber, "PERTINENT"] : ["#7a7d77", "À VOIR"]);
  const pill = (o) => (o.dates_ok === 1 ? ["#e3ecc8", C.deep, "✓ " + o.dates_info] : o.dates_ok === -1 ? ["#f3dcdc", "#8a2a2a", "✗ " + o.dates_info] : ["#ece9dc", "#6b6e66", "? " + (o.dates_info || "Dates à vérifier")]);
  function digest(offers, follow, cfg, title) {
    const link = base + "/stage/", n = offers.length;
    const card = (o) => { const [bg, lab] = tone(o.score), [pb, pc, pt] = pill(o), ex = stripTags(o.description).replace(/\s+/g, " ").slice(0, 230);
      return `<tr><td style="padding:0 28px 14px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${C.line};background:#fff"><tr><td width="6" style="background:${bg};font-size:0">&nbsp;</td><td style="padding:14px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="font:700 19px/1.15 ${COND};color:${C.ink};text-transform:uppercase;letter-spacing:.01em"><a href="${esc(o.url)}" style="color:${C.ink};text-decoration:none">${esc(o.title)}</a></td><td align="right" valign="top" width="64" style="font:700 22px ${COND};color:${bg}">${o.score}<span style="font:11px ${MONO};color:#8a8d85">/100</span></td></tr></table>
<div style="font:13px/1.5 ${SANS};color:#3b4043;margin:4px 0 8px">${esc([o.company, o.location].filter(Boolean).join(" — ") || "Entreprise non précisée")}</div>
<div style="margin:0 0 8px"><span style="display:inline-block;background:${pb};color:${pc};font:11px ${MONO};padding:3px 7px;letter-spacing:.04em">${esc(pt)}</span> <span style="display:inline-block;font:11px ${MONO};color:${bg};padding:3px 0 3px 6px;letter-spacing:.1em">${lab}</span></div>
${ex ? `<div style="font:13px/1.55 ${SANS};color:#555a5d;margin:0 0 10px">${esc(ex)}…</div>` : ""}
<a href="${esc(o.url)}" style="display:inline-block;background:${C.char};color:${C.olive};font:700 13px ${COND};letter-spacing:.14em;text-transform:uppercase;text-decoration:none;padding:9px 16px">Voir l'offre →</a> <span style="font:11px ${MONO};color:#8a8d85;margin-left:8px">${esc(o.source)}</span></td></tr></table></td></tr>`; };
    const fl = (o) => `<tr><td style="padding:0 28px 8px;font:13px/1.5 ${SANS};color:#3b4043">• <a href="${esc(o.url)}" style="color:${C.deep}"><b>${esc(o.title)}</b></a> — ${esc(o.company || "")} <span style="color:#8a8d85">(postulé le ${esc((o.applied_at || "").slice(0, 10))})</span></td></tr>`;
    const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head><body style="margin:0;background:${C.paper}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${n ? esc(offers[0].title + " — " + (offers[0].company || "")) : "Relances de candidatures"}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper}"><tr><td align="center" style="padding:22px 10px"><table role="presentation" width="640" cellpadding="0" cellspacing="0" style="width:100%;max-width:640px;background:${C.card};border:1px solid ${C.line}">
<tr><td style="background:${C.char};padding:16px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td width="44"><img src="${esc(base)}/brand/email/mark.png" width="36" height="36" alt="" style="display:block;border:0"></td><td><span style="font:700 20px ${COND};letter-spacing:.14em;color:${C.olive};text-transform:uppercase">TACTX <span style="color:${C.bone}">MW</span></span><div style="font:11px ${MONO};letter-spacing:.2em;color:#9aa09a;text-transform:uppercase">Veille stage R&amp;T</div></td></tr></table></td></tr>
<tr><td style="background:${C.olive};height:4px;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:26px 28px 8px"><div style="font:12px ${MONO};letter-spacing:.16em;color:${C.deep};text-transform:uppercase;margin:0 0 8px">Stage BUT 3 · ${esc(cfg.start.split("-").reverse().join("/"))} → ${esc(cfg.end.split("-").reverse().join("/"))} (± ${cfg.flex_days} j)</div>
<h1 style="font:600 32px/1.05 ${COND};text-transform:uppercase;color:${C.ink};margin:0 0 6px">${n ? n + (n > 1 ? " nouvelles offres" : " nouvelle offre") : "Candidatures à relancer"}</h1></td></tr>
${offers.map(card).join("")}
${follow.length ? `<tr><td style="padding:12px 28px 6px"><div style="font:700 16px ${COND};letter-spacing:.12em;text-transform:uppercase;color:${C.amber}">À relancer</div></td></tr>${follow.map(fl).join("")}` : ""}
<tr><td style="padding:10px 28px 24px"><a href="${esc(link)}" style="font:13px ${SANS};color:${C.deep}">Ouvrir le suivi des offres et candidatures →</a></td></tr>
<tr><td style="background:${C.char};padding:16px 28px;font:12px/1.6 ${SANS};color:#9aa09a">Envoyé automatiquement par votre serveur TACTX MW. Règle les seuils et les sources dans <a href="${esc(link)}" style="color:${C.olive}">/stage</a>.</td></tr></table></td></tr></table></body></html>`;
    const text = (n ? n + " nouvelle(s) offre(s) de stage\n\n" + offers.map((o, i) => `${i + 1}. [${o.score}/100] ${o.title}\n   ${[o.company, o.location].filter(Boolean).join(" — ")}\n   ${o.dates_info}\n   ${o.url}\n`).join("\n") : "") + (follow.length ? "\nÀ relancer :\n" + follow.map((o) => `- ${o.title} (${o.company || "?"}) — postulé le ${(o.applied_at || "").slice(0, 10)}\n  ${o.url}`).join("\n") + "\n" : "") + `\nSuivi : ${link}\n`;
    return { html, text };
  }
  async function notify(cfg, { force = false } = {}) {
    if (!mail.enabled || !cfg.to) return 0;
    const offers = db.prepare("SELECT * FROM stage_offers WHERE emailed=0 AND status='new' AND score>=? ORDER BY score DESC, id DESC LIMIT ?").all(cfg.notify_min_score, cfg.max_per_mail);
    const cut = new Date(now().getTime() - cfg.followup_days * DAY).toISOString(), follow = db.prepare("SELECT * FROM stage_offers WHERE status='applied' AND followup_sent=0 AND applied_at IS NOT NULL AND applied_at<=? ORDER BY applied_at LIMIT 20").all(cut);
    if (!offers.length && !follow.length) return 0;
    const best = offers[0], subject = offers.length ? `[Stage R&T] ${offers.length} nouvelle${offers.length > 1 ? "s" : ""} offre${offers.length > 1 ? "s" : ""} — meilleure : ${best.score}/100 ${best.title.slice(0, 60)}` : `[Stage R&T] ${follow.length} candidature${follow.length > 1 ? "s" : ""} à relancer`;
    const d = digest(offers, follow, cfg, subject); let sent = 0;
    for (const to of cfg.to.split(",").map((x) => x.trim()).filter(Boolean)) { await mail.send({ to, subject, text: d.text, html: d.html }); sent++; }
    if (sent) { const m1 = db.prepare("UPDATE stage_offers SET emailed=1 WHERE id=?"), m2 = db.prepare("UPDATE stage_offers SET followup_sent=1 WHERE id=?"); for (const o of offers) m1.run(o.id); for (const o of follow) m2.run(o.id); }
    return offers.length + follow.length;
  }
  async function testMail(to) {
    if (!mail.enabled) throw err("Courrier non configuré (SMTP_HOST et PUBLIC_URL dans .env).", 503); const cfg = getCfg(); to = String(to || cfg.to.split(",")[0] || "").trim(); if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(to)) throw err("Adresse e-mail invalide.");
    let offers = db.prepare("SELECT * FROM stage_offers ORDER BY score DESC, id DESC LIMIT 3").all(); if (!offers.length) offers = [{ title: "Stage — Technicien réseaux et télécoms (exemple)", company: "Entreprise exemple", location: "Lyon (69)", url: base + "/stage/", description: "Exemple d'offre pour vérifier la mise en page du récapitulatif.", score: 78, dates_ok: 1, dates_info: "Dates compatibles : mars 2027 → juin 2027", source: "Test" }];
    const d = digest(offers, [], cfg, "[TEST] Veille stage R&T"); await mail.send({ to, subject: "[TEST] Veille stage R&T — aperçu du récapitulatif", text: d.text, html: d.html }); return { ok: true };
  }

  /* offres */
  const outOffer = (o) => ({ ...o, manual: !!o.manual, emailed: !!o.emailed, followup_sent: !!o.followup_sent, reasons: o.reasons ? o.reasons.split(" · ") : [], description: undefined, excerpt: stripTags(o.description).replace(/\s+/g, " ").slice(0, 320) });
  function offers(q) {
    const w = [], a = []; if (q.status && STATUSES.includes(q.status)) { w.push("status=?"); a.push(q.status); } else if (q.status === "active") w.push("status NOT IN ('rejected','ignored')");
    if (q.min) { w.push("score>=?"); a.push(+q.min || 0); } if (q.dates === "ok") w.push("dates_ok>=0"); if (q.q) { w.push("(title LIKE ? OR company LIKE ? OR location LIKE ?)"); const l = "%" + String(q.q).replace(/[%_]/g, "") + "%"; a.push(l, l, l); }
    return db.prepare("SELECT * FROM stage_offers" + (w.length ? " WHERE " + w.join(" AND ") : "") + " ORDER BY (status='new') DESC, score DESC, found_at DESC LIMIT 600").all(...a).map(outOffer);
  }
  function updOffer(id, b) {
    const o = db.prepare("SELECT * FROM stage_offers WHERE id=?").get(id); if (!o) return null; const st = "status" in b ? String(b.status) : o.status; if (!STATUSES.includes(st)) throw err("Statut invalide.");
    const ap = st === "applied" && o.status !== "applied" ? iso() : st === "applied" ? o.applied_at : o.applied_at; db.prepare("UPDATE stage_offers SET status=?, notes=?, applied_at=?, followup_sent=? WHERE id=?").run(st, "notes" in b ? String(b.notes).slice(0, 4000) : o.notes, ap, st === "applied" && o.status !== "applied" ? 0 : o.followup_sent, id); return outOffer(db.prepare("SELECT * FROM stage_offers WHERE id=?").get(id));
  }
  function rescore() { const cfg = getCfg(); let n = 0; const up = db.prepare("UPDATE stage_offers SET score=?, dates_ok=?, dates_info=?, reasons=? WHERE id=?"); for (const o of db.prepare("SELECT * FROM stage_offers WHERE status IN ('new','seen')").all()) { const ev = evaluate(o, cfg, now()); up.run(ev.score, ev.ok, ev.info, ev.reasons.join(" · "), o.id); n++; } return n; }
  const counts = () => { const r = Object.fromEntries(db.prepare("SELECT status, COUNT(*) c FROM stage_offers GROUP BY status").all().map((x) => [x.status, x.c])); r.total = Object.values(r).reduce((a, b) => a + b, 0); r.top = db.prepare("SELECT COUNT(*) c FROM stage_offers WHERE score>=70 AND status IN ('new','seen','interested')").get().c; return r; };
  const csv = () => { const q = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; return "﻿" + ["score;statut;titre;entreprise;lieu;dates;source;lien;notes;trouvée le;postulé le"].concat(db.prepare("SELECT * FROM stage_offers ORDER BY score DESC").all().map((o) => [o.score, o.status, o.title, o.company, o.location, o.dates_info, o.source, o.url, o.notes, o.found_at.slice(0, 10), (o.applied_at || "").slice(0, 10)].map(q).join(";"))).join("\r\n"); };
  const state = () => { const c = getCfg(), last = +get("stage:last_run") || 0; return { cfg: c, mail: { enabled: !!mail.enabled, from: mail.from || "" }, creds: creds(), counts: counts(), sources: sources(), running, progress, last_run: last ? new Date(last).toISOString() : null, next_run: c.enabled && last ? new Date(last + c.every_min * 60000).toISOString() : null, runs: db.prepare("SELECT * FROM stage_runs ORDER BY id DESC LIMIT 15").all().map((r) => ({ ...r, detail: (() => { try { return JSON.parse(r.detail); } catch { return []; } })() })), statuses: STATUSES, presets: PRESETS }; };

  async function testSource(id) {
    const s = db.prepare("SELECT * FROM stage_sources WHERE id=?").get(id); if (!s) return null; const cfg = getCfg(); robots = new Map(); lastHost = new Map();
    try { const items = await collect(row(s), cfg), ev = items.map((it) => ({ it, ev: evaluate(it, cfg, now()) })), kept = ev.filter((x) => !x.ev.reject && x.ev.score >= cfg.min_score).sort((a, b) => b.ev.score - a.ev.score);
      return { ok: true, found: items.length, kept: kept.length, sample: kept.slice(0, 6).map((x) => ({ title: x.it.title, company: x.it.company, score: x.ev.score, dates: x.ev.info, url: x.it.url })), rejected: ev.length - kept.length }; }
    catch (e) { return { ok: false, error: String(e.message || e).slice(0, 300) }; }
  }

  /* routes /api/admin/stage/… : renvoie [code, objet] ou [code, null, {csv}] */
  async function api(m, q, u, getBody) {
    const id = (x) => +x; let mm;
    if (q === "/" && m === "GET") return [200, state()];
    if (q === "/offers" && m === "GET") return [200, offers(Object.fromEntries(u.searchParams))];
    if (q === "/offers" && m === "POST") { const b = await getBody(), url = String(b.url || "").trim(); if (!/^https?:\/\/\S+$/i.test(url)) throw err("Adresse de l'offre invalide."); const cfg = getCfg(), src = { id: null, kind: "manual", name: "Ajout manuel" };
      const r = ingest(src, { title: String(b.title || "").trim() || url, company: b.company, location: b.location, url, description: b.description || "" }, cfg, { manual: true, force: true }); return [r === "new" ? 201 : 200, { result: r }]; }
    if ((mm = q.match(/^\/offers\/(\d+)$/))) { if (m === "PUT") { const r = updOffer(id(mm[1]), await getBody()); return r ? [200, r] : [404, { error: "Introuvable." }]; } if (m === "DELETE") return db.prepare("DELETE FROM stage_offers WHERE id=?").run(id(mm[1])).changes ? [200, { ok: true }] : [404, { error: "Introuvable." }]; }
    if (q === "/config" && m === "PUT") { const c = setCfg(await getBody()); return [200, { cfg: c }]; }
    if (q === "/rescore" && m === "POST") return [200, { rescored: rescore() }];
    if (q === "/sources" && m === "POST") return [201, addSource(await getBody())];
    if ((mm = q.match(/^\/sources\/(\d+)(\/test)?$/))) { if (mm[2] && m === "POST") { const r = await testSource(id(mm[1])); return r ? [200, r] : [404, { error: "Introuvable." }]; }
      if (m === "PUT") { const r = updSource(id(mm[1]), await getBody()); return r ? [200, r] : [404, { error: "Introuvable." }]; }
      if (m === "DELETE") { const s = db.prepare("SELECT kind FROM stage_sources WHERE id=?").get(id(mm[1])); if (!s) return [404, { error: "Introuvable." }]; if (s.kind === "francetravail" || s.kind === "adzuna") throw err("Source intégrée : désactivez-la plutôt.", 409); db.prepare("DELETE FROM stage_sources WHERE id=?").run(id(mm[1])); return [200, { ok: true }]; } }
    if (q === "/run" && m === "POST") { if (running) return [409, { error: "Une veille est déjà en cours." }]; runNow("manual").catch((e) => log("[tactx-mw] veille stage : " + e.message)); return [202, { started: true }]; }
    if (q === "/mail-test" && m === "POST") return [200, await testMail((await getBody()).to)];
    if (q === "/export" && m === "GET") return [200, null, { csv: csv() }];
    return [404, { error: "Introuvable." }];
  }

  /* planification : vérifie chaque minute si la prochaine veille est due */
  seedSources();
  function start() { if (timer || !auto || env.STAGE_AUTORUN === "0") return; timer = setInterval(() => { try { const c = getCfg(), last = +get("stage:last_run") || 0; if (c.enabled && !running && now().getTime() - last >= c.every_min * 60000) runNow("auto").catch((e) => log("[tactx-mw] veille stage : " + e.message)); } catch (e) { log("[tactx-mw] veille stage : " + e.message); } }, 60000); timer.unref(); }
  const stop = () => { if (timer) clearInterval(timer); timer = null; };
  start();
  return { api, runNow, testMail, notify, evaluate: (it) => evaluate(it, getCfg(), now()), getCfg, setCfg, sources, addSource, offers, updOffer, counts, rescore, stop, ingest, state, isRunning: () => running };
}
module.exports = { PRESETS, createStage, evaluate, parseDates, checkDates, extractJobPostings, extractLinks, parseFeed, stripTags, norm, DEFAULTS };
