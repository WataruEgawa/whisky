/* Static assets only. Change the revision whenever the offline file list changes. */
const scopeURL = self.registration.scope;
const prefix = 'atelier-whisky:' + scopeURL + ':';
const revision = prefix + '3';
const files = [
  'css/daily.css', 'js/daily.js',
  './', 'manifest.webmanifest', 'assets/icon.png', 'assets/journey.webp',
  'assets/desk.webp', 'assets/aroma.webp', 'assets/shelf.webp', 'assets/chapters.webp',
  'css/desk.css', 'css/senses.css', 'css/label.css',
  'js/bottle.js', 'js/senses.js', 'js/label.js',
  'css/atelier.css', 'css/rally.css', 'css/journal.css', 'css/journey.css',
  'css/settings.css', 'css/fieldguide.css', 'css/travel.css',
  'data/geo.js', 'data/journey.js', 'data/catalog.js', 'data/maps.js',
  'js/config.js', 'js/journal.js', 'js/rally.js', 'js/fieldguide.js',
  'js/settings.js', 'js/travel.js', 'js/app.js',
  'data/content.js',
  'assets/people/campbeltown.webp', 'assets/people/highland.webp',
  'assets/people/islay.webp', 'assets/people/japanese.webp',
  'assets/people/lowland.webp', 'assets/people/speyside.webp'
];
const urls = new Set(files.map(path => new URL(path, scopeURL).href));
const indexURL = new URL('index.html', scopeURL).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(revision);
    await cache.addAll([...urls].map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== revision) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range') || request.headers.has('authorization')) return;
  const url = new URL(request.url);
  const key = url.origin + url.pathname;
  const asset = key === indexURL ? scopeURL : key;
  if (!urls.has(asset)) return;

  // Always prefer a fresh deployment. Never store a URL with query parameters.
  event.respondWith((async () => {
    let response;
    try {
      response = await fetch(request);
    } catch (error) {
      const saved = await caches.match(asset, { cacheName: revision });
      if (saved) return saved;
      throw error;
    }
    if (response.status >= 500) return (await caches.match(asset, { cacheName: revision })) || response;
    if (response.status === 200 && !url.search && !response.redirected &&
        !/private|no-store/i.test(response.headers.get('cache-control') || '')) {
      const copy = response.clone();
      event.waitUntil(caches.open(revision).then(cache => cache.put(asset, copy)).catch(() => {}));
    }
    return response;
  })());
});
