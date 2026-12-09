/* تخزين دون اتصال: كل ملفات المنصة محلية، فتكفي زيارة واحدة */
const V = 'pwa3-v12';
const FILES = ['./', 'index.html', 'online.html', 'css/style.css', 'css/online.css', 'css/theme.css', 'js/i18n.js', 'js/lib.js', 'js/icons.js', 'js/core.js', 'js/time.js', 'js/letters.js',
  'js/buzzers.js', 'js/party.js', 'js/home.js', 'js/net.js', 'js/online.js', 'js/online-games.js', 'data/bank.js', 'data/curated.js', 'data/unique.js', 'assets/ahmed.png', 'manifest.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => { })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; // Firebase والخطوط تمر مباشرة
  // الشبكة أولًا مع إعادة التحقق من الخادم (لا نسخة قديمة من ذاكرة المتصفح)، والنسخة المخزنة عند انقطاع الاتصال
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
