/* node:http : le serveur n'écoute aucun port ; le service worker appelle directement son gestionnaire de requêtes. */
module.exports = { createServer: (handler) => ({ handler, listen() { return this; }, close() {}, on() { return this; }, address: () => ({ port: 0 }) }) };
