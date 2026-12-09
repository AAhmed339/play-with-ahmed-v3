/* طھط®ط²ظٹظ† ط¯ظˆظ† ط§طھطµط§ظ„: ظƒظ„ ظ…ظ„ظپط§طھ ط§ظ„ظ…ظ†طµط© ظ…ط­ظ„ظٹط©طŒ ظپطھظƒظپظٹ ط²ظٹط§ط±ط© ظˆط§ط­ط¯ط© */
const V = 'pwa3-v20';
const FILES = ['./', 'index.html', 'online.html', 'css/style.css', 'css/online.css', 'css/theme.css', 'js/i18n.js', 'js/lib.js', 'js/icons.js', 'js/core.js', 'js/time.js', 'js/letters.js',
  'js/buzzers.js', 'js/party.js', 'js/guess-art.js', 'js/secret-games.js', 'js/secret-local.js', 'js/secret-online.js', 'js/home.js', 'js/net.js', 'js/online.js', 'js/online-games.js', 'data/bank.js', 'data/curated.js', 'data/unique.js', 'assets/ahmed.png', 'manifest.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => { })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; // Firebase ظˆط§ظ„ط®ط·ظˆط· طھظ…ط± ظ…ط¨ط§ط´ط±ط©
  // ط§ظ„ط´ط¨ظƒط© ط£ظˆظ„ظ‹ط§ ظ…ط¹ ط¥ط¹ط§ط¯ط© ط§ظ„طھط­ظ‚ظ‚ ظ…ظ† ط§ظ„ط®ط§ط¯ظ… (ظ„ط§ ظ†ط³ط®ط© ظ‚ط¯ظٹظ…ط© ظ…ظ† ط°ط§ظƒط±ط© ط§ظ„ظ…طھطµظپط­)طŒ ظˆط§ظ„ظ†ط³ط®ط© ط§ظ„ظ…ط®ط²ظ†ط© ط¹ظ†ط¯ ط§ظ†ظ‚ط·ط§ط¹ ط§ظ„ط§طھطµط§ظ„
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
