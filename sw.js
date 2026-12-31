/* Service worker Next One: hanya menyimpan cangkang tampilan. Data (Apps Script) TIDAK pernah di-cache. */
const VER = 'nextone-v43';
const SHELL = ['./', 'index.html', 'app.js?v=43', 'style.css?v=43', 'manifest.json', 'favicon.png', 'logo.png', 'art-login.jpg', 'art-head.jpg', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* ketuk notifikasi: fokuskan aplikasi (atau buka) lalu ke halamannya */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.target) || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    if (list.length) { if (target) list[0].postMessage({ nav: target }); return list[0].focus(); }
    return self.clients.openWindow('./');
  }));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;       /* API Google & CDN: langsung ke jaringan */
  if (u.pathname.endsWith('/config.js')) { e.respondWith(fetch(r).catch(() => caches.match(r))); return; } /* URL API selalu terbaru */
  /* halaman utama: jaringan dulu (maks. 2,5 detik) agar pembaruan langsung terpakai; cache bila lambat/offline */
  if (r.mode === 'navigate') {
    e.respondWith(caches.open(VER).then(c => {
      const net = fetch(r.url, { cache: 'no-cache' }).then(res => { if (res && res.ok) c.put('index.html', res.clone()); return res; });
      const dariCache = () => c.match('index.html').then(h => h || net);
      return Promise.race([net, new Promise(ok => setTimeout(ok, 2500)).then(dariCache)]).catch(dariCache);
    }));
    return;
  }
  /* stale-while-revalidate: tampil cepat dari cache, diam-diam diperbarui */
  e.respondWith(caches.open(VER).then(c => c.match(r).then(hit => {
    const net = fetch(r).then(res => { if (res && res.ok) c.put(r, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  })));
});
