// Hämtar alltid det senaste när det finns uppkoppling och använder den sparade kopian annars.
const LAGER = 'engelska-ligan-v1';
const FILER = ['./', 'index.html', 'style.css', 'app.js', 'fragor.json', 'manifest.webmanifest',
  'fonts/league-latin.woff2', 'fonts/familjen-latin.woff2', 'fonts/familjen-latin-ext.woff2',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(LAGER)
    .then(c => c.addAll(FILER.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(n => n.startsWith('engelska-ligan-') && n !== LAGER).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith(hamta(request));
});
async function hamta(request) {
  const lager = await caches.open(LAGER);
  const sparad = await lager.match(request, { ignoreSearch: true });
  // Typsnitt och ikoner ändras aldrig under samma namn.
  if (sparad && /\/(fonts|icons)\//.test(request.url)) return sparad;
  const natet = fetch(request, { cache: 'no-cache' }).then(r => { if (r.ok) lager.put(request, r.clone()); return r; });
  if (!sparad) return natet;
  // Vänta högst tre sekunder på ett trögt nät innan den sparade kopian används.
  const vantan = new Promise(klar => setTimeout(() => klar(sparad), 3000));
  return Promise.race([natet.catch(() => sparad), vantan]);
}
