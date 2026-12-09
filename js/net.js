/* طبقة الاتصال: واجهة واحدة بتطبيقين
   - firebase: قاعدة Firebase Realtime Database مع هوية مجهولة (للعب الحقيقي)
   - local: محاكٍ على نفس الجهاز بين تبويبات المتصفح (للاختبار دون إنترنت) — يُفعَّل بإضافة ?net=local للرابط
   كل المسارات نسبية إلى جذر الغرف v3rooms/<الرمز>/ */

export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCBRom4GQuYcoKm2rOgJxC4w08wYXzlpnY', authDomain: 'play-with-ahmed.firebaseapp.com', projectId: 'play-with-ahmed',
  databaseURL: 'https://play-with-ahmed-default-rtdb.europe-west1.firebasedatabase.app', storageBucket: 'play-with-ahmed.firebasestorage.app',
  messagingSenderId: '917956078477', appId: '1:917956078477:web:328a4bc1ea9c5847c2ebc4',
};
const ROOT = 'v3rooms';
export const TS = { '.sv': 'timestamp' }; // علامة «وقت الخادم»

export async function connect(kind = 'firebase') { return kind === 'local' ? localNet() : firebaseNet(); }

async function firebaseNet() {
  const V = '12.0.0', base = `https://www.gstatic.com/firebasejs/${V}/`;
  const [{ initializeApp }, A, D] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-database.js')]);
  const app = initializeApp(FIREBASE_CONFIG), auth = A.getAuth(app), db = D.getDatabase(app);
  await A.setPersistence(auth, A.browserSessionPersistence); // كل تبويب هوية مستقلة، وتبقى بعد التحديث
  await auth.authStateReady();
  const user = auth.currentUser || (await A.signInAnonymously(auth)).user;
  let offset = 0, synced = false; D.onValue(D.ref(db, '.info/serverTimeOffset'), s => { if (!synced) offset = s.val() || 0; });
  let online = true;
  const r = p => D.ref(db, `${ROOT}/${p}`);
  const fix = v => JSON.parse(JSON.stringify(v), (k, x) => (x && x['.sv'] === 'timestamp') ? D.serverTimestamp() : x);
  const net = {
    kind: 'firebase', uid: user.uid,
    now: () => Date.now() + offset,
    get online() { return online; },
    async get(p) { return (await D.get(r(p))).val(); },
    set: (p, v) => D.set(r(p), fix(v)),
    update: (p, v) => D.update(r(p), fix(v)),
    remove: p => D.remove(r(p)),
    push: (p, v) => D.push(r(p), fix(v)),
    on(p, cb) { return D.onValue(r(p), s => cb(s.val()), e => console.warn('listen', p, e)); },
    onAdded(p, cb) { return D.onChildAdded(r(p), s => cb(s.key, s.val())); },
    onDisconnect(p, v) { D.onDisconnect(r(p)).update(fix(v)); },
    /** مزامنة أدق للساعة مع الخادم: يكتب وقت الخادم ويقرؤه عدة مرات ويأخذ العيّنة ذات أقصر زمن ذهاب وإياب */
    async syncClock(p) {
      let best = null;
      for (let i = 0; i < 6; i++) {
        try {
          const d0 = Date.now(), t0 = performance.now();
          await D.set(r(p), D.serverTimestamp());
          const rtt = performance.now() - t0, sv = (await D.get(r(p))).val();
          if (typeof sv === 'number' && (!best || rtt < best.rtt)) best = { rtt, off: sv - (d0 + rtt / 2) };
        } catch (e) { console.warn('clock', e); break; }
      }
      if (best) { offset = best.off; synced = true; }
      return best;
    },
    /** ينشئ الغرفة فقط إن لم تكن موجودة (القواعد ترفض الكتابة فوق غرفة قائمة) */
    async create(code, meta) { try { await D.set(r(`${code}/meta`), fix(meta)); return true; } catch { return false; } },
  };
  // بعد تعريف net: أول استدعاء لهذا المستمع قد يأتي فورًا
  D.onValue(D.ref(db, '.info/connected'), s => { online = !!s.val(); net.onStatus && net.onStatus(online); });
  return net;
}

/* ---------- محاكٍ محلي بين التبويبات ---------- */
function localNet() {
  const KEY = 'pwa3:localnet', ch = new BroadcastChannel('pwa3net');
  let uid = sessionStorage.getItem('pwa3:uid'); if (!uid) { uid = 'u' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('pwa3:uid', uid); }
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const parts = p => p.split('/').filter(Boolean);
  const getAt = (t, p) => parts(p).reduce((o, k) => (o == null ? undefined : o[k]), t);
  const resolve = v => JSON.parse(JSON.stringify(v ?? null), (k, x) => (x && x['.sv'] === 'timestamp') ? Date.now() : x);
  const prune = o => { if (o && typeof o === 'object') { for (const k of Object.keys(o)) { o[k] = prune(o[k]); if (o[k] === null || (typeof o[k] === 'object' && !Object.keys(o[k]).length)) delete o[k]; } } return o; };
  const write = (p, fn) => {
    const t = load(); const ks = parts(p); let o = t;
    for (let i = 0; i < ks.length - 1; i++) { if (typeof o[ks[i]] !== 'object' || o[ks[i]] === null) o[ks[i]] = {}; o = o[ks[i]]; }
    fn(o, ks[ks.length - 1]); prune(t); localStorage.setItem(KEY, JSON.stringify(t)); ch.postMessage(1); fire();
  };
  const subs = new Set();
  const fire = () => { const t = load(); subs.forEach(s => s(t)); };
  ch.onmessage = fire; addEventListener('storage', e => { if (e.key === KEY) fire(); });
  let pushN = 0;
  const net = {
    kind: 'local', uid, now: () => Date.now(), online: true,
    async get(p) { return getAt(load(), p) ?? null; },
    async set(p, v) { write(p, (o, k) => { o[k] = resolve(v); }); },
    async update(p, v) { const rv = resolve(v); for (const [k, x] of Object.entries(rv)) write(p + '/' + k, (o, kk) => { o[kk] = x; }); },
    async remove(p) { write(p, (o, k) => { delete o[k]; }); },
    async push(p, v) { const k = Date.now().toString(36) + (pushN++).toString(36) + uid.slice(1, 4); await net.set(p + '/' + k, v); return { key: k }; },
    on(p, cb) {
      let last; const s = t => { const v = getAt(t, p) ?? null, j = JSON.stringify(v); if (j !== last) { last = j; cb(v); } };
      subs.add(s); setTimeout(() => s(load())); return () => subs.delete(s);
    },
    onAdded(p, cb) {
      const seen = new Set(); const s = t => { const v = getAt(t, p) || {}; for (const k of Object.keys(v).sort()) if (!seen.has(k)) { seen.add(k); cb(k, v[k]); } };
      subs.add(s); setTimeout(() => s(load())); return () => subs.delete(s);
    },
    // محاكاة Firebase: كتابات الانقطاع تُنفَّذ عند إغلاق التبويب
    onDisconnect(p, v) { (net._dis = net._dis || new Map()).set(p, v); if (!net._disOn) { net._disOn = true; addEventListener('pagehide', () => subs.clear() || net._dis.forEach((x, k) => { if (getAt(load(), k.split('/')[0] + '/meta')) net.update(k, x); })); } },
    async syncClock() { return { rtt: 0, off: 0 }; },
    async create(code, meta) { if (getAt(load(), code + '/meta')) return false; await net.set(code + '/meta', meta); return true; },
  };
  return net;
}
