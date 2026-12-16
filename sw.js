// Sem cache: a página e os arquivos vêm sempre da rede, para nunca ficar preso
// numa versão velha do jogo. Ao ativar, limpa o que o service worker antigo guardou.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', () => {});
