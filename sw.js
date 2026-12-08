/* Mallita: permite abrir la página sin internet y la vuelve instalable.
   - La página (index.html) y el asistente: primero la red; si no hay, la copia guardada.
   - Las mallas (mallas.json o planes/*.json): se muestran al instante desde la copia y se actualizan por detrás.
   - Nada de otros sitios (fuentes, pdf.js, servidores de Cloudflare) se guarda aquí. */
const CACHE = 'mallita-a5f6b6d0af';
const BASE = ['./', 'index.html', 'mallas.json', 'manifest.webmanifest', 'favicon-32.png', 'icon-192.png', 'planes/index.json', 'planes/up-comun.json'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(BASE.map(u => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith('mallita-') || k.startsWith('mi-malla-')) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/planes/') || u.pathname.endsWith('/mallas.json')) {
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(r);
      const net = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
    return res;
  }).catch(() => caches.match(r).then(h => h || (r.mode === 'navigate' ? caches.match('index.html') : undefined))));
});
