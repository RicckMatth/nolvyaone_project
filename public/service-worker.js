/* Network-first by design: never cache authenticated pages, API responses, or workspace data. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
// Intentionally no fetch handler: installable shell requires connectivity.
