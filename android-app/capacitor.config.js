/* Configuration Capacitor. Par défaut l'application est AUTONOME : site, carte, bibliothèque, formation et comptes sont dans l'APK
   et le « serveur TACTX » tourne dans l'application (local/sw-main.js). Aucun serveur n'est nécessaire.
   Option avancée : TACTX_URL=https://serveur npx cap sync android → l'application ouvre ce serveur à la place (mode connecté). */
const raw = (process.env.TACTX_URL || "").trim().replace(/\/+$/, "");
const url = /^https?:\/\/[^\s]+$/i.test(raw) ? raw : "";
module.exports = {
  appId: "org.tactx.mw",
  appName: "TACTX MW",
  webDir: "www",
  backgroundColor: "#151819",
  android: { allowMixedContent: false },
  server: url ? { url, cleartext: /^http:\/\//i.test(url), androidScheme: "https", errorPath: "offline.html" } : { androidScheme: "https" }
};
