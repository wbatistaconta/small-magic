// Guarda o jogo no celular para abrir rápido e continuar funcionando sem rede.
// - A página (index.html) vem sempre da rede primeiro: versão nova chega na hora.
// - Os arquivos do jogo (código, imagens, áudio) são guardados: o nome do código
//   muda quando ele muda, então nunca fica preso numa versão velha.
// Ao ativar, limpa caches de versões antigas.
const CACHE = 'small-magic-v3';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const r = await fetch(req);
        const c = await caches.open(CACHE);
        c.put(req, r.clone());
        return r;
      } catch {
        return (await caches.match(req)) || Response.error();
      }
    })());
    return;
  }
  e.respondWith((async () => {
    const hit = await caches.match(req);
    if (hit) return hit;
    const r = await fetch(req);
    if (r.ok) {
      const c = await caches.open(CACHE);
      c.put(req, r.clone());
    }
    return r;
  })());
});
