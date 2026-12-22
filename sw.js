/* FORJA PWA Service Worker
   Mantém o ciclo de vida do PWA sem interceptar requisições da aplicação.
   Isso evita servir HTML/JS antigo ou interferir na autenticação e nas APIs.
*/
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Remove caches antigos criados por versões anteriores do FORJA.
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((key) => key.startsWith('forja-shell-'))
        .map((key) => caches.delete(key))
    );
    await self.clients.claim();
  })());
});
