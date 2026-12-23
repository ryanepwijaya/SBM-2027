// Service worker: aplikasi tetap bisa dibuka tanpa internet
const VERSION = 'sbm27-v138-202612231545';
const SHELL = [
  './', 'index.html', 'css/app.css', 'manifest.webmanifest',
  'js/app.js', 'js/store.js', 'js/search.js', 'js/catalog.js', 'js/icons.js',
  'data/sbm.json', 'data/sbm-2026.json', 'data/wilayah.json', 'js/rute.js', 'js/bab.js', 'js/entries-more.js', 'js/hitung.js', 'js/massal.js', 'js/ln.js', 'js/pbj.js', 'js/perubahan.js', 'js/alat2.js', 'js/tujuan.js', 'js/luarnegeri.js', 'js/lncontoh.js', 'js/beta.js', 'js/bilah.js', 'js/beranda.js', 'js/paham.js', 'js/paham-kamus.js', 'js/paham-tanya.js', 'js/hal-pen.js', 'data/pengguna.json', 'video/cari-pintar.jpg', 'video/tampilan-baru.jpg', 'js/pengumuman.js', 'js/pindah.js', 'js/uji.js', 'js/docx-mini.js', 'js/glide.js', 'js/hyph.js', 'js/calc.js', 'js/prov-art.js', 'js/hal.js', 'js/rujukan.js', 'js/versi.js', 'js/tanggal.js', 'js/bagi.js', 'js/pasal.js', 'data/pmk-perjadin.json', 'data/pmk-perjadin-ln.json',
  // pustaka Unduh PDF dan Unduh Excel, agar tetap jalan tanpa internet walau belum pernah dipakai
  'vendor/jspdf.umd.min.js', 'vendor/jspdf.plugin.autotable.min.js', 'vendor/xlsx.mini.min.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-64.png', 'icons/ryanepwijaya.jpg',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Jaringan dulu (agar pembaruan cepat masuk), cache sebagai cadangan offline.
// PDF: cache dulu setelah pertama kali dibuka.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const isPdf = req.url.endsWith('.pdf') || req.url.includes('.pdf#');
  // Video diputar bertahap (potongan 206) dan besar: biarkan browser yang mengurus
  if (/\.mp4($|\?)/.test(req.url)) return;
  if (isPdf) {
    e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(VERSION).then((c) => c.put(req, copy));
      return res;
    })));
    return;
  }
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
