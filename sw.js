// The offline helper for the Order Now app. Built from sw.template.js by build.js.
// Keeps a copy of the page, icons and fonts on the phone, so it opens fast and works with no signal.
// Orders and the catalog go to Google directly (POST); the page saves its own copy of the catalog.
const V = 'dfo-app-0311f8acb4';
const CORE = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dfo-app-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (r.mode === 'navigate' && u.origin === location.origin) { // the page: the newest when there's signal (3 s), else the saved copy
    e.respondWith(new Promise(done => {
      let settled = false; const fall = () => caches.match('./', { cacheName: V }).then(m => { if (!settled && m) { settled = true; done(m); } });
      const t = setTimeout(fall, 3000);
      fetch(r).then(res => { clearTimeout(t); if (res.ok) { const copy = res.clone(); caches.open(V).then(c => c.put('./', copy)); } if (!settled) { settled = true; done(res); } })
        .catch(() => { clearTimeout(t); caches.match('./', { cacheName: V }).then(m => { if (!settled) { settled = true; done(m || Response.error()); } }); });
    }));
    return;
  }
  if (u.origin === location.origin) { e.respondWith(caches.match(r, { ignoreSearch: true }).then(m => m || fetch(r))); return; }
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) { // the Art Deco fonts, saved after the first visit
    e.respondWith(caches.open('dfo-fonts').then(c => c.match(r).then(m => { const f = fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }).catch(() => m); return m || f; })));
  }
});
