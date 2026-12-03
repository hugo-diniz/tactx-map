/* Fichiers du projet lus par le code du serveur, embarqués dans le service worker (clé = nom de fichier). */
module.exports = {
  "mooc.json": JSON.stringify(require("../../../content/mooc.json")),
  "mooc.en.json": JSON.stringify(require("../../../content/mooc.en.json")),
  "default.json": JSON.stringify(require("../../../content/default.json")),
  "content.default.json": JSON.stringify(require("../../../content/default.json"))
};
