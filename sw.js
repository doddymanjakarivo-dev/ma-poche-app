/* MA POCHE - Service Worker avec mise à jour automatique */
const VERSION = 'v2-' + Date.now();

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
});