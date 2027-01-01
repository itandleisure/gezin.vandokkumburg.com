// Service worker van Gezin: pushmeldingen en offline opstarten.
// Eigen bestanden (en sessie.js/updates.js van familie): eerst het netwerk, zodat je online altijd de nieuwste versie hebt
// (cache: 'no-cache', dus een snelle 304 als er niets veranderd is). Elke geslaagde versie gaat ook in de cache `gezin-app`;
// zonder internet (of als het netwerk na NET_MS nog niets geeft) komt het bestand uit die cache, zodat de app offline opstart.
// Bibliotheken met een vast versienummer (supabase-js op jsDelivr) en het lettertype: eerst uit de cache.
// Supabase-aanvragen, weer-API's enz. laat hij met rust. Opnames van Voorlezen staan niet hier maar in IndexedDB
// (updates.js wist bij een nieuwe versie alle caches; deze cache vult zich daarna vanzelf weer).
const CACHE = 'gezin-app';
const NET_MS = 5000;
const SUPA_ESM = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';
const FILES = ['./', 'index.html', 'styles.css', 'manifest.webmanifest', 'config.js', 'app.js', 'dagstart.js', 'push.js', 'zoeken.js', 'taken.js', 'kijken.js',
  'dagvragen.js', 'dagvragen.json', 'weer.js', 'klussen.js', 'uitjes.js', 'bonnetjes.js', 'documenten.js', 'pdfmaken.js', 'lasten.js',
  'coouder.js', 'regelbord.js', 'financieel.js', 'voorlezen.js', 'offline.js', 'luisteren/', 'luisteren/luisteren.js', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  '../sessie.js', '../updates.js'];
const STATIC = /^https:\/\/(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;

// jsDelivr-modules importeren elkaar ("/npm/..."): die ook meteen bewaren, anders start de app offline pas na een tweede online bezoek
async function keepModule(cache, url, seen = new Set()) {
  if (seen.has(url) || seen.size > 40) return; seen.add(url);
  const r = await fetch(url); if (!r.ok) return;
  await cache.put(url, r.clone());
  const txt = await r.text(), deps = new Set();
  for (const m of txt.matchAll(/(?:from\s*|import\s*\(?\s*)["'](\/npm\/[^"']+)["']/g)) deps.add(new URL(m[1], url).href);
  await Promise.all([...deps].map(d => keepModule(cache, d, seen).catch(() => {})));
}
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(FILES.map(f => fetch(new URL(f, self.registration.scope), { cache: 'no-cache' })
      .then(r => r.ok && c.put(new URL(f, self.registration.scope).href, r)).catch(() => {})));
    await keepModule(c, SUPA_ESM).catch(() => {});
  })());
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

function withTimeout(p, ms) { return Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('traag')), ms))]); }
async function networkFirst(req) {
  const c = await caches.open(CACHE);
  const url = new URL(req.url); url.search = '';               // ?v=110 van updates.js: zelfde bestand
  const key = url.href;
  try {
    const r = await withTimeout(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }), NET_MS);
    if (r.ok && r.type === 'basic') c.put(key, r.clone()).catch(() => {});
    return r;
  } catch (err) {
    const hit = await c.match(key) || (key.endsWith('/') && await c.match(key + 'index.html')) || (!url.pathname.includes('/luisteren/') && req.mode === 'navigate' && (await c.match(new URL('./', self.registration.scope).href) || await c.match(new URL('index.html', self.registration.scope).href)));
    if (hit) return hit;
    return fetch(req);                                            // laatste poging; geeft de echte netwerkfout
  }
}
async function cacheFirst(req) {
  const c = await caches.open(CACHE);
  const hit = await c.match(req.url);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok || r.type === 'opaque') c.put(req.url, r.clone()).catch(() => {});
  return r;
}
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const url = new URL(r.url);
  if (url.origin === self.location.origin) {
    if (r.headers.get('range')) return;                           // geluid/video: gewoon laten
    e.respondWith(networkFirst(r));
  } else if (STATIC.test(r.url)) e.respondWith(cacheFirst(r));
  // Supabase, weer-API's enz.: gewoon laten
});

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Gezin', {
    body: d.body || '', tag: d.tag || 'gezin', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  // Paden als '/#taken' gelden binnen de app (familie.vandokkumburg.com/gezin/), niet vanaf de root van het domein
  const url = new URL(String(e.notification.data && e.notification.data.url || './').replace(/^\//, ''), self.registration.scope).href;
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of list) { if ('focus' in c) { await c.focus(); if ('navigate' in c) await c.navigate(url).catch(() => {}); return; } }
    if (self.clients.openWindow) await self.clients.openWindow(url);
  })());
});
