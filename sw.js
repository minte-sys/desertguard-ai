/* DesertGuard AI service worker.
 * Caches the app shell so the checkout works with no signal after the first visit.
 * Strategy: cache-first for app files, refreshed in the background when online.
 * AI model files (CDN) are cached after first use. Weather is never cached here; the app saves the last forecast itself.
 */
const CACHE = 'desertguard-v10';
const MODEL_CACHE = 'desertguard-model'; // AI scripts and weights, cached after first use
const MODEL_HOSTS = ['cdn.jsdelivr.net', 'storage.googleapis.com', 'tfhub.dev', 'www.kaggle.com'];
const SHELL = ['./', './index.html', './css/app.css', './config/hazard-weights.js', './js/logic.js', './js/store.js', './js/detect.js', './js/app.js',
               './js/art.js', './js/raml.js', './js/legacy.js',
               './js/i18n.js', './js/i18n-more.js', './js/i18n-ar-data.js', './js/i18n-ar.js', './js/art2.js', './js/challenge.js', './js/stages.js', './js/stages2.js', './js/ramlart.js', './js/scene.js', './js/compare.js', './js/replay.js',
               './fonts/outfit-latin-var.woff2', './fonts/inter-latin-var.woff2', './fonts/noto-sans-arabic-400.woff2',
               './manifest.webmanifest', './icon.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== MODEL_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (MODEL_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.open(MODEL_CACHE).then(async c => { const hit = await c.match(req); if (hit) return hit; const res = await fetch(req); if (res.ok) c.put(req, res.clone()); return res; }));
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => { if (res && res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const res = await net;
    if (res) return res;
    if (req.mode === 'navigate') return (await cache.match('./index.html')) || Response.error();
    return Response.error();
  }));
});
