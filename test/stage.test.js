/* Veille de stages : sources (page JobPosting, flux RSS, France Travail, Adzuna simulés), notes, dates, doublons, robots.txt, e-mail, suivi, sécurité. */
const assert = require("assert"), http = require("http"), net = require("net"), fs = require("fs"), os = require("os"), path = require("path");
const S = require("../api/stage.js");
(async () => {
  /* --- notes et dates (fonctions pures) --- */
  const cfg = { ...S.DEFAULTS }, now = new Date("2026-11-23T10:00:00Z"), ev = (title, description, x = {}) => S.evaluate({ title, description, ...x }, cfg, now);
  const good = ev("Stage Technicien Réseaux et Télécoms (H/F)", "BUT R&T 3e année. Du 15 mars 2027 au 11 juin 2027. Cisco, VLAN, Linux.");
  assert(good.score >= 80 && good.ok === 1, "offre idéale : " + good.score);
  assert.strictEqual(ev("Alternance technicien réseau", "").reject, "alternance"); assert.strictEqual(ev("Technicien réseau", "CDI", { contract: "CDI" }).reject, "contrat cdi");
  assert(ev("Développeur React", "poste en CDI").reject === "pas un stage");
  const late = ev("Stage administrateur réseau", "Stage du 1er septembre 2027 au 28 février 2028, BAC+3"); assert(late.ok === -1 && late.score < good.score - 40, "hors période pénalisé : " + late.score + " " + late.info);
  const m5 = ev("Stage cybersécurité", "Master 2 ingénieur, avril à juin 2027"); assert(m5.score < ev("Stage cybersécurité", "BAC+3 BUT, avril à juin 2027").score - 25, "BAC+5 pénalisé");
  assert.strictEqual(ev("Stage réseaux", "début avril 2027, 10 à 12 semaines").ok, 1); assert.strictEqual(ev("Stage réseaux", "dates à définir").ok, 0);
  assert.strictEqual(S.parseDates("du 15/03/2027 au 11/06/2027", 2027).dates.length, 2);
  assert.strictEqual(S.parseDates("de novembre à février 2027", 2027).dates[0].date.getUTCFullYear(), 2026, "année déduite");
  assert.strictEqual(S.checkDates("publié le 12/11/2026", cfg, now).ok, 0, "une date passée n'est pas la période du stage");
  assert.strictEqual(S.extractJobPostings('<script type="application/ld+json">{"@graph":[{"@type":"JobPosting","title":"Stage R&amp;T","hiringOrganization":{"name":"Acme"},"description":"<p>Du 15 mars 2027</p>","jobLocation":{"address":{"addressLocality":"Lyon"}}}]}</script>', "https://x.fr/a")[0].location, "Lyon");
  assert.strictEqual(S.parseFeed('<rss><channel><item><title><![CDATA[Stage A]]></title><link>https://x.fr/1</link><description>d</description></item></channel></rss>', "https://x.fr")[0].title, "Stage A");

  /* --- faux serveurs : site d'offres, API France Travail / Adzuna, SMTP --- */
  const hits = [], board = http.createServer((q, r) => {
    hits.push(q.method + " " + q.url); const j = (o) => { r.writeHead(200, { "content-type": "application/json" }); r.end(JSON.stringify(o)); }, h = (t) => { r.writeHead(200, { "content-type": "text/html" }); r.end(t); };
    if (q.url === "/robots.txt") { r.writeHead(200); return r.end("User-agent: *\nDisallow: /prive/\n"); }
    if (q.url === "/offres") return h('<a href="/offres/1">Stage Technicien réseaux BUT R&amp;T (H/F)</a><a href="/offres/2">Stage commercial grand compte</a><a href="/prive/3">Stage réseau confidentiel</a><a href="/contact">Nous contacter pour un devis</a>');
    if (q.url === "/offres/1") return h('<script type="application/ld+json">' + JSON.stringify({ "@type": "JobPosting", title: "Stage Technicien réseaux BUT R&T (H/F)", hiringOrganization: { name: "Orange Test" }, jobLocation: { address: { addressLocality: "Lyon" } }, description: "<p>BUT R&T 3e année, du 15 mars 2027 au 11 juin 2027. Cisco, VLAN, supervision.</p>", datePosted: "2026-11-20" }) + "</script>");
    if (/^\/liste\?p=\d$/.test(q.url)) return h(q.url.endsWith("1") ? '<a href="/o/11">Technicien télécoms fibre optique (H/F)</a><a href="/mentions">Mentions légales du site</a>' : '<a href="/o/12">Technicien support réseau (H/F)</a>');
    if (q.url === "/o/11" || q.url === "/o/12") return h('<script type="application/ld+json">' + JSON.stringify({ "@type": "JobPosting", title: q.url === "/o/11" ? "Technicien télécoms fibre optique (H/F)" : "Technicien support réseau (H/F)", hiringOrganization: { name: "Défense SA" }, description: "BUT R&T 3e année. Du 15 mars 2027 au 11 juin 2027. VLAN, Cisco, supervision.", employmentType: "INTERN" }) + "</script>");
    if (q.url === "/offres/2") return h("<p>Stage commercial, vente de licences, septembre 2027</p>");
    if (q.url === "/rss.xml") { r.writeHead(200, { "content-type": "application/rss+xml" }); return r.end('<rss><channel><item><title>Stage administrateur systèmes et réseaux (BAC+3)</title><link>https://rss.example/1?utm_source=x</link><description>Linux, Proxmox, VPN. Avril à juin 2027, 10 semaines. Nantes.</description></item><item><title>Alternance développeur</title><link>https://rss.example/2</link><description>alternance</description></item></channel></rss>'); }
    if (q.url.startsWith("/ft/token")) return j({ access_token: "tok-ft", expires_in: 1499 });
    if (q.url.startsWith("/ft/search")) { assert.strictEqual(q.headers.authorization, "Bearer tok-ft"); return j({ resultats: [{ id: "A1", intitule: "Stage Technicien réseaux BUT R&T (H/F)", description: "BUT R&T. Mars à juin 2027.", entreprise: { nom: "Orange Test" }, lieuTravail: { libelle: "69 - Lyon" }, typeContrat: "CDD", dateCreation: "2026-11-21T08:00:00Z", origineOffre: { urlOrigine: "https://ft.example/offre/A1" } }, { id: "A2", intitule: "Stage technicien télécoms fibre", description: "Stage de 3 mois, avril à juin 2027, Licence pro.", entreprise: { nom: "Fibre SAS" }, lieuTravail: { libelle: "44 - Nantes" }, typeContrat: "CDD" }] }); }
    if (q.url.startsWith("/adz/")) return j({ results: [{ id: "z1", title: "Stage Ingénieur réseaux 5G", description: "Master 2, septembre 2026.", redirect_url: "https://adz.example/z1", company: { display_name: "Telco" }, location: { display_name: "Paris" }, created: "2026-11-20" }, { id: "z2", title: "Stage cybersécurité SOC junior", description: "BAC+3 BUT, avril à juin 2027, supervision, firewall", redirect_url: "https://adz.example/z2", company: { display_name: "SecuCorp" }, location: { display_name: "Toulouse" }, created: "2026-11-22" }] });
    r.writeHead(404); r.end("nope");
  }); await new Promise((ok) => board.listen(0, "127.0.0.1", ok)); const B = "http://127.0.0.1:" + board.address().port;
  const inbox = [], smtp = net.createServer((c) => { let data = false, cur = "", msg = [], buf = ""; c.write("220 fake\r\n"); c.on("data", (d) => { buf += d; let i; while ((i = buf.indexOf("\r\n")) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 2);
    if (data) { if (l === ".") { data = false; inbox.push({ raw: msg.join("\r\n"), to: cur }); msg = []; c.write("250 queued\r\n"); } else msg.push(l.startsWith("..") ? l.slice(1) : l); continue; }
    if (/^EHLO/i.test(l)) c.write("250 fake\r\n"); else if (/^MAIL FROM/i.test(l)) c.write("250 ok\r\n"); else if (/^RCPT TO:<([^>]+)>/i.test(l)) { cur = l.match(/<([^>]+)>/)[1]; c.write("250 ok\r\n"); } else if (/^DATA/i.test(l)) { data = true; c.write("354 go\r\n"); } else if (/^QUIT/i.test(l)) { c.write("221 bye\r\n"); c.end(); } else c.write("250 ok\r\n"); } }); c.on("error", () => {}); });
  await new Promise((ok) => smtp.listen(0, "127.0.0.1", ok));
  Object.assign(process.env, { SMTP_HOST: "127.0.0.1", SMTP_PORT: String(smtp.address().port), SMTP_ALLOW_PLAIN: "1", MAIL_FROM: "TACTX MW <veille@tactx.example>", PUBLIC_URL: "https://tactx.example", STAGE_ALLOW_PRIVATE: "1", STAGE_DELAY_MS: "0", STAGE_AUTORUN: "0",
    FRANCETRAVAIL_ID: "id", FRANCETRAVAIL_SECRET: "secret", FRANCETRAVAIL_TOKEN_URL: B + "/ft/token", FRANCETRAVAIL_API: B + "/ft/search", ADZUNA_ID: "a", ADZUNA_KEY: "k", ADZUNA_API: B + "/adz/" });
  const { createServer } = require("../api/server.js"), file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "stg-")), "s.db"), api = createServer({ file, adminPassword: "mot-de-passe-test-1", ocr: false, log: () => {} });
  await new Promise((ok) => api.listen(0, "127.0.0.1", ok)); const A = "http://127.0.0.1:" + api.address().port; let ck = "";
  const J = async (m, p, b) => { const r = await fetch(A + p, { method: m, headers: { ...(m !== "GET" ? { "content-type": "application/json" } : {}), cookie: ck }, body: m !== "GET" ? JSON.stringify(b || {}) : undefined }); const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { s: r.status, j, r }; };
  assert.strictEqual((await J("GET", "/api/admin/stage")).s, 401, "refusé sans connexion");
  const l = await J("POST", "/api/mooc/login", { email: "admin@tactx.local", password: "mot-de-passe-test-1" }); ck = (l.r.headers.getSetCookie() || []).map((c) => c.split(";")[0]).join("; ");
  /* un compte non administrateur ne passe pas */
  const rg = await J("POST", "/api/mooc/register", { email: "eleve@example.org", name: "Élève", password: "mot-de-passe-eleve-1" }); const admCk = ck;
  if (rg.s === 200 || rg.s === 201) { ck = (rg.r.headers.getSetCookie() || []).map((c) => c.split(";")[0]).join("; "); if (ck) assert.strictEqual((await J("GET", "/api/admin/stage")).s, 403, "refusé aux comptes non administrateurs"); ck = admCk; }
  let st = (await J("GET", "/api/admin/stage")).j; assert(st.mail.enabled && st.creds.francetravail && st.creds.adzuna && st.sources.length === 2, "état initial"); assert(st.sources.every((s) => s.enabled), "France Travail et Adzuna actives (clés présentes)");
  assert.strictEqual((await J("PUT", "/api/admin/stage/config", { enabled: true, to: "" })).s, 400, "destinataire obligatoire");
  assert.strictEqual((await J("PUT", "/api/admin/stage/config", { start: "2027-06-11", end: "2027-03-15" })).s, 400, "dates incohérentes");
  assert.strictEqual((await J("PUT", "/api/admin/stage/config", { to: "moi@example.org", queries: ["stage réseaux"], enabled: true })).s, 200);
  assert.strictEqual((await J("POST", "/api/admin/stage/sources", { kind: "html", name: "x", url: "javascript:alert(1)" })).s, 400);
  const html = (await J("POST", "/api/admin/stage/sources", { kind: "html", name: "Site entreprise", url: B + "/offres", follow: true })).j, rss = (await J("POST", "/api/admin/stage/sources", { kind: "rss", name: "Flux", url: B + "/rss.xml" })).j;
  assert.strictEqual((await J("POST", "/api/admin/stage/sources", { kind: "html", name: "x", url: B + "/liste", link_re: "([" })).s, 400, "motif invalide refusé");
  const lst = (await J("POST", "/api/admin/stage/sources", { kind: "html", name: "Liste filtrée", url: B + "/liste?p={page}", pages: 2, link_re: "/o/\\d+", assume_stage: true, follow: true })).j; assert(lst.pages === 2 && lst.assume_stage && lst.link_re === "/o/\\d+");
  const tst = (await J("POST", "/api/admin/stage/sources/" + html.id + "/test")).j; assert(tst.ok && tst.kept >= 1 && /Orange/.test(JSON.stringify(tst.sample)) || tst.sample[0].title.includes("Technicien"), "test de source");
  assert.strictEqual((await J("GET", "/api/admin/stage/offers")).j.length, 0, "le test n'enregistre rien");

  /* --- première veille --- */
  const waitRun = async () => { for (let i = 0; i < 200; i++) { const s = (await J("GET", "/api/admin/stage")).j; if (!s.running) return s; await new Promise((r) => setTimeout(r, 50)); } throw new Error("veille trop longue"); };
  const M0 = inbox.length; assert.strictEqual((await J("POST", "/api/admin/stage/run")).s, 202); st = await waitRun(); const run1 = st.runs[0]; assert(!run1.error, "pas d'erreur : " + run1.error);
  let offers = (await J("GET", "/api/admin/stage/offers")).j; const titles = offers.map((o) => o.title);
  assert(offers.some((o) => /Technicien réseaux BUT/.test(o.title)) && offers.some((o) => /fibre/.test(o.title)) && offers.some((o) => /SOC/.test(o.title)) && offers.some((o) => /administrateur systèmes/.test(o.title)), "offres attendues : " + titles.join(" | "));
  assert(titles.some((t) => /Technicien télécoms fibre optique/.test(t)) && titles.some((t) => /Technicien support réseau/.test(t)), "liste paginée + motif d'adresse + page déjà filtrée : " + titles.join(" | "));
  assert(!titles.some((t) => /Mentions légales/.test(t)), "liens hors motif ignorés");
  assert(!titles.some((t) => /commercial|Alternance/.test(t)), "hors sujet / alternance exclus : " + titles.join(" | "));
  assert.strictEqual(titles.filter((t) => /Technicien réseaux BUT/.test(t)).length, 1, "doublon entre le site et France Travail fusionné");
  assert(!hits.some((h) => h.includes("/prive/")), "robots.txt respecté"); assert(offers[0].score >= offers[offers.length - 1].score && offers[0].score >= 80, "tri par score");
  assert(offers.every((o) => !/Ingénieur réseaux 5G/.test(o.title)) || offers.find((o) => /5G/.test(o.title)).score < 50, "BAC+5 hors période très bas");
  assert.strictEqual(inbox.length, M0 + 1, "un e-mail récapitulatif"); const raw = inbox[M0].raw, dec = require("node:child_process").execFileSync("python3", ["-c", "import sys,email,email.policy;m=email.message_from_bytes(sys.stdin.buffer.read(),policy=email.policy.default);print(m['Subject']);print(m.get_body(preferencelist=('html',)).get_content())"], { input: raw }).toString();
  assert(inbox[M0].to === "moi@example.org" && /\[Stage R&T\] \d+ nouvelles? offres?/.test(dec) && /Voir l'offre/.test(dec) && /Dates compatibles/.test(dec) && /brand\/email\/mark\.png/.test(dec), "contenu du mail");

  /* --- seconde veille : aucun doublon, aucun nouvel e-mail --- */
  const n1 = offers.length; await J("POST", "/api/admin/stage/run"); st = await waitRun(); offers = (await J("GET", "/api/admin/stage/offers")).j; assert.strictEqual(offers.length, n1, "pas de doublon"); assert.strictEqual(inbox.length, M0 + 1, "pas de nouvel e-mail sans nouvelle offre"); assert.strictEqual(st.runs[0].added, 0);

  /* --- suivi des candidatures, relance, ajout manuel, export, nouvelle note --- */
  const o = offers[0]; assert.strictEqual((await J("PUT", "/api/admin/stage/offers/" + o.id, { status: "bidon" })).s, 400);
  const up = (await J("PUT", "/api/admin/stage/offers/" + o.id, { status: "applied", notes: "CV envoyé à Mme Martin" })).j; assert(up.status === "applied" && up.applied_at && up.notes.includes("Martin"));
  const dbx = api.db; dbx.prepare("UPDATE stage_offers SET applied_at=? WHERE id=?").run(new Date(Date.now() - 9 * 864e5).toISOString(), o.id);
  await J("POST", "/api/admin/stage/run"); await waitRun(); assert.strictEqual(inbox.length, M0 + 2, "e-mail de relance"); assert(/relancer/i.test(Buffer.from(inbox[M0 + 1].raw.match(/^Subject: =\?UTF-8\?B\?(\S+)\?=/m)[1], "base64").toString()));
  await J("POST", "/api/admin/stage/run"); await waitRun(); assert.strictEqual(inbox.length, M0 + 2, "la relance n'est envoyée qu'une fois");
  assert.strictEqual((await J("POST", "/api/admin/stage/offers", { url: "https://exemple.fr/offre", title: "Stage R&T trouvé ailleurs", company: "Acme" })).s, 201);
  assert((await J("GET", "/api/admin/stage/offers?status=interested")).j.some((x) => x.manual && x.company === "Acme"), "ajout manuel");
  const csv = (await J("GET", "/api/admin/stage/export")).j; assert(/^.?score;statut/.test(csv) && /Martin/.test(csv), "export CSV");
  assert.strictEqual((await J("PUT", "/api/admin/stage/config", { keywords: ["supervision"] })).s, 200); assert((await J("POST", "/api/admin/stage/rescore")).j.rescored >= 1);
  assert.strictEqual((await J("POST", "/api/admin/stage/mail-test", { to: "autre@example.org" })).s, 200); assert.strictEqual(inbox[inbox.length - 1].to, "autre@example.org");
  assert.strictEqual((await J("DELETE", "/api/admin/stage/sources/1")).s, 409, "source intégrée non supprimable"); assert.strictEqual((await J("DELETE", "/api/admin/stage/sources/" + rss.id)).s, 200);
  assert.strictEqual((await J("GET", "/api/admin/stage")).j.sources.length, 4); assert((await J("GET", "/api/admin/stage")).j.presets.length >= 5, "sources prêtes à l'emploi");

  /* --- sécurité : adresses privées refusées quand STAGE_ALLOW_PRIVATE n'est pas défini --- */
  const { createStage } = S; const env2 = { ...process.env }; delete env2.STAGE_ALLOW_PRIVATE; const st2 = createStage({ db: api.db, get: (k) => { const r = api.db.prepare("SELECT value FROM settings WHERE key=?").get(k); return r ? r.value : null; }, set: () => {}, mail: { enabled: false }, env: env2, auto: false });
  const bad = st2.sources().find((s) => s.kind === "html"); const r3 = await st2.api("POST", "/sources/" + bad.id + "/test", new URL("http://x/"), async () => ({})); assert(/privée refusée/.test(r3[1].error || ""), "SSRF : " + JSON.stringify(r3[1]));
  st2.stop(); api.close(); board.close(); smtp.close(); console.log("stage OK");
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
