// Startet die App auch ohne Internet. Speichert nur die Dateien der App, nie deine Einträge.
const CACHE = 'stunden-app-1';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k.startsWith('stunden-app-') && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
// Erst das Netz, damit neue Versionen ankommen. Nach 3 Sekunden oder ohne Netz die gespeicherte Datei.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  const net = fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy))); }
    return r;
  });
  const saved = () => caches.open(CACHE).then(c => c.match(key));
  e.respondWith(Promise.race([net, new Promise((_, no) => setTimeout(no, 3000))]).catch(() => saved().then(r => r || net)));
});
