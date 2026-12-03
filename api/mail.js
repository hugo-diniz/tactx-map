/* Envoi d'e-mails par SMTP, sans dépendance : TLS implicite (port 465) ou STARTTLS (587/25), AUTH PLAIN/LOGIN, texte UTF-8.
   Configuration par variables d'environnement : SMTP_HOST, SMTP_PORT, SMTP_SECURE (true = TLS implicite), SMTP_USER, SMTP_PASS, MAIL_FROM.
   Sans SMTP_HOST, le courrier est désactivé (enabled = false) et le site fonctionne comme avant. */
"use strict";
const net = require("node:net"), tls = require("node:tls"), crypto = require("node:crypto");

const enc = (s) => /^[\x20-\x7e]*$/.test(s) ? s : "=?UTF-8?B?" + Buffer.from(s, "utf8").toString("base64") + "?=";
const addr = (s) => { const m = String(s || "").match(/<([^<>\s]+@[^<>\s]+)>/) || String(s || "").match(/([^<>\s]+@[^<>\s]+)/); return m ? m[1] : ""; };
const clean = (s) => String(s == null ? "" : s).replace(/[\r\n]+/g, " ").trim();

/* corps du message : fins de ligne CRLF, « dot-stuffing », lignes courtes en quoted-printable pour rester compatible avec tous les serveurs */
function qp(text) {
  return String(text).replace(/\r\n|\r|\n/g, "\n").split("\n").map((line) => {
    let out = ""; for (const b of Buffer.from(line, "utf8")) out += (b >= 33 && b <= 126 && b !== 61) || b === 32 ? String.fromCharCode(b) : "=" + b.toString(16).toUpperCase().padStart(2, "0");
    out = out.replace(/ $/, "=20"); const parts = []; while (out.length > 74) { let cut = 73; if (out[cut - 1] === "=") cut -= 1; else if (out[cut - 2] === "=") cut -= 2; parts.push(out.slice(0, cut) + "="); out = out.slice(cut); } parts.push(out); return parts.join("\r\n");
  }).join("\r\n");
}
function build({ from, to, subject, text, html, headers, bulk, host }) {
  const id = crypto.randomBytes(12).toString("hex"), bd = "=_tmw_" + id, extra = Object.entries(headers || {}).filter(([k, v]) => /^[A-Za-z-]+$/.test(k) && v != null).map(([k, v]) => `${k}: ${clean(v)}`);
  const head = [`From: ${from}`, `To: ${to}`, `Subject: ${enc(clean(subject))}`, `Date: ${new Date().toUTCString().replace("GMT", "+0000")}`, `Message-ID: <${id}@${host || "tactx-mw"}>`,
    "MIME-Version: 1.0", html ? `Content-Type: multipart/alternative; boundary="${bd}"` : "Content-Type: text/plain; charset=UTF-8", ...(html ? [] : ["Content-Transfer-Encoding: quoted-printable"]),
    ...(bulk ? ["Precedence: bulk"] : ["Auto-Submitted: auto-generated", "X-Auto-Response-Suppress: All"]), ...extra].join("\r\n");
  const part = (type, body) => `Content-Type: ${type}; charset=UTF-8\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\n${qp(body)}`;
  const body = html ? `--${bd}\r\n${part("text/plain", text)}\r\n--${bd}\r\n${part("text/html", html)}\r\n--${bd}--` : qp(text);
  return (head + "\r\n\r\n" + body).split("\r\n").map((l) => (l.startsWith(".") ? "." + l : l)).join("\r\n");
}

function createMailer(env = process.env, log = console.log) {
  const cfg = { host: env.SMTP_HOST || "", port: +env.SMTP_PORT || (/^(1|true|yes)$/i.test(env.SMTP_SECURE || "") ? 465 : 587), secure: /^(1|true|yes)$/i.test(env.SMTP_SECURE || ""), user: env.SMTP_USER || "", pass: env.SMTP_PASS || "", from: env.MAIL_FROM || "", timeout: +env.SMTP_TIMEOUT_MS || 15000, rejectUnauthorized: !/^(0|false|no)$/i.test(env.SMTP_TLS_VERIFY || "") };
  if (!cfg.from && cfg.host) cfg.from = "TACTX MW <" + (cfg.user.includes("@") ? cfg.user : "no-reply@" + cfg.host) + ">";
  const enabled = !!(cfg.host && addr(cfg.from));

  /* dialogue SMTP : lit les réponses ligne à ligne (codes multi-lignes « 250- »), chaque commande attend son code */
  function session(sock) {
    let buf = "", wait = null; const q = [];
    const feed = () => { for (;;) { const i = buf.indexOf("\n"); if (i < 0) return; const line = buf.slice(0, i).replace(/\r$/, ""); buf = buf.slice(i + 1); q.push(line); if (/^\d{3} /.test(line) || /^\d{3}$/.test(line)) { const lines = q.splice(0); if (wait) { const w = wait; wait = null; w(lines); } else pending.push(lines); } } };
    sock.on("error", () => {});   /* un écouteur permanent : sans lui, une coupure entre deux lectures ferait planter le serveur */
    const pending = []; const on = (d) => { buf += d.toString("utf8"); feed(); }; sock.on("data", on);
    const read = () => new Promise((ok, ko) => { if (pending.length) return ok(pending.shift()); wait = ok; sock.once("error", ko); sock.once("close", () => ko(new Error("Connexion SMTP fermée."))); });
    const expect = async (codes) => { const r = await read(), c = +r[r.length - 1].slice(0, 3); if (!codes.includes(c)) throw new Error("SMTP " + r[r.length - 1].slice(0, 120)); return r; };
    const cmd = async (c, codes) => { sock.write(c + "\r\n"); return expect(codes); };
    return { sock, read, expect, cmd, detach() { sock.off("data", on); } };
  }

  async function send({ to, subject, text, html, headers, bulk }) {
    if (!enabled) throw new Error("Courrier désactivé.");
    const rcpt = addr(to); if (!rcpt || /[\r\n]/.test(String(to))) throw new Error("Destinataire invalide.");
    const sock0 = await new Promise((ok, ko) => { const s = cfg.secure ? tls.connect({ host: cfg.host, port: cfg.port, servername: cfg.host, rejectUnauthorized: cfg.rejectUnauthorized }) : net.connect({ host: cfg.host, port: cfg.port }); s.setTimeout(cfg.timeout, () => { s.destroy(); ko(new Error("Délai SMTP dépassé.")); }); s.once(cfg.secure ? "secureConnect" : "connect", () => ok(s)); s.once("error", ko); });
    let s = session(sock0), sock = sock0;
    try {
      await s.expect([220]); const name = "tactx-mw"; let ext = (await s.cmd("EHLO " + name, [250])).join("\n");
      if (!cfg.secure && /STARTTLS/i.test(ext)) {
        await s.cmd("STARTTLS", [220]); s.detach(); const up = tls.connect({ socket: sock0, servername: cfg.host, rejectUnauthorized: cfg.rejectUnauthorized }); await new Promise((ok, ko) => { up.once("secureConnect", ok); up.once("error", ko); }); up.setTimeout(cfg.timeout, () => up.destroy());
        s = session(up); sock = up; ext = (await s.cmd("EHLO " + name, [250])).join("\n");
      } else if (!cfg.secure && cfg.user && !/^(1|true|yes)$/i.test(env.SMTP_ALLOW_PLAIN || "")) throw new Error("Le serveur n'offre pas STARTTLS : connexion refusée pour ne pas envoyer le mot de passe en clair (SMTP_ALLOW_PLAIN=1 pour l'autoriser).");
      if (cfg.user) {
        if (/AUTH[^\n]*PLAIN/i.test(ext)) await s.cmd("AUTH PLAIN " + Buffer.from("\0" + cfg.user + "\0" + cfg.pass).toString("base64"), [235]);
        else if (/AUTH[^\n]*LOGIN/i.test(ext)) { await s.cmd("AUTH LOGIN", [334]); await s.cmd(Buffer.from(cfg.user).toString("base64"), [334]); await s.cmd(Buffer.from(cfg.pass).toString("base64"), [235]); }
        else throw new Error("Aucune méthode d'authentification SMTP prise en charge.");
      }
      await s.cmd("MAIL FROM:<" + addr(cfg.from) + ">", [250]); await s.cmd("RCPT TO:<" + rcpt + ">", [250, 251]); await s.cmd("DATA", [354]);
      sock.write(build({ from: cfg.from, to: rcpt, subject, text, html, headers, bulk, host: cfg.host }) + "\r\n.\r\n"); await s.expect([250]); try { await s.cmd("QUIT", [221]); } catch { /* le serveur peut fermer sans répondre */ }
    } finally { try { sock.destroy(); } catch { /* déjà fermée */ } }
  }
  /* envoi « au mieux » : ne bloque jamais la requête de l'utilisateur et ne divulgue pas l'erreur ; l'échec est seulement journalisé */
  const trySend = (m) => send(m).then(() => true).catch((e) => { log("[tactx-mw] e-mail non envoyé : " + String(e.message).slice(0, 160)); return false; });
  return { enabled, send, trySend, from: cfg.from, host: cfg.host };
}
module.exports = { createMailer, build, qp, addr };
