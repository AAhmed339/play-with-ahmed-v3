/* أدوات مشتركة بين اللعب المحلي واللعب المتصل: أدوات DOM، المطابقة العربية، الصوت، النوافذ، الاحتفال */
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const rand = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = arr => arr[rand(arr.length)];
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const fmtNum = n => Number(n).toLocaleString('ar-SA-u-nu-latn');

/* ---------- مطابقة الإجابات العربية ---------- */
const Ar = {
  norm(s) {
    return String(s ?? '')
      .replace(/[٠-٩]/g, d => AR_DIGITS.indexOf(d))
      .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/[ً-ْٰـ]/g, '')     // تشكيل وتطويل
      .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^\p{L}\p{N}\s.]/gu, ' ')
      .toLowerCase().replace(/\s+/g, ' ').trim()
      // آخر الكلمة: التاء المفتوحة والتاء المربوطة والهاء سواء (مكتبة = مكتبه = مكتبت)
      .replace(/(\p{L}{2,})[ته](?=\s|$)/gu, '$1ه');
  },
  // يحذف «ال» و«و/ب/ل» الملتصقة الشائعة من بداية كل كلمة للمقارنة المرنة
  core(s) {
    return Ar.norm(s).split(' ').map(w => w.length > 3 && w.startsWith('ال') ? w.slice(2) : w)
      .filter(w => !['و', 'في', 'من', 'هو', 'هي'].includes(w)).join(' ');
  },
  lev(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, i) => i), cur = new Array(n + 1);
    for (let i = 1; i <= m; i++) {
      cur[0] = i;
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      [prev, cur] = [cur, prev];
    }
    return prev[n];
  },
  /** يقارن إجابة اللاعب بالإجابة وبدائلها. يعيد {ok, level:'exact'|'near'|'no', target} */
  match(input, answer, aliases = []) {
    const inp = Ar.core(input); if (!inp) return { ok: false, level: 'no' };
    const targets = [answer, ...aliases].filter(Boolean);
    const num = s => { const t = Ar.norm(s).replace(/,/g, ''); return /^-?\d+(\.\d+)?$/.test(t) ? parseFloat(t) : null; };
    let best = { ok: false, level: 'no' };
    for (const t of targets) {
      const tc = Ar.core(t);
      const ni = num(input), nt = num(t);
      if (ni !== null && nt !== null) { if (ni === nt) return { ok: true, level: 'exact', target: t }; continue; }
      if (inp === tc) return { ok: true, level: 'exact', target: t };
      // تطابق بلا مسافات (عبدالله / عبد الله)
      if (inp.replace(/ /g, '') === tc.replace(/ /g, '')) return { ok: true, level: 'exact', target: t };
      const d = Ar.lev(inp, tc), L = Math.max(inp.length, tc.length);
      const tol = L <= 3 ? 0 : L <= 6 ? 1 : L <= 12 ? 2 : 3;
      if (d <= tol) best = { ok: true, level: 'near', target: t };
      // الإجابة الطويلة: قبول ذكر الكلمة المميزة (مثل «زيدان» لـ«زين الدين زيدان»)
      const words = tc.split(' ').filter(w => w.length >= 4);
      if (!best.ok && tc.includes(' ') && inp.length >= 4 && words.some(w => Ar.lev(w, inp) <= (w.length > 6 ? 1 : 0)))
        best = { ok: true, level: 'near', target: t };
    }
    return best;
  },
  firstLetter(word) { const w = Ar.core(word).replace(/ /g, ''); return w[0] || ''; },
};

/* ---------- الصوت ---------- */
const Sound = {
  ctx: null, on: true,
  ensure() { if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { } } if (this.ctx?.state === 'suspended') this.ctx.resume(); return this.ctx; },
  tone(freq, dur = .12, type = 'sine', vol = .18, when = 0) {
    if (!this.on) return; const c = this.ensure(); if (!c) return;
    const t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02);
  },
  tick() { this.tone(880, .05, 'square', .06); },
  ok() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, .16, 'triangle', .16, i * .08)); },
  bad() { this.tone(180, .35, 'sawtooth', .12); this.tone(140, .35, 'sawtooth', .1, .05); },
  go() { this.tone(1046, .25, 'square', .14); },
  ready() { this.tone(523, .12, 'square', .1); },
  win() { [523, 659, 784, 659, 784, 1047].forEach((f, i) => this.tone(f, .2, 'triangle', .16, i * .12)); },
  boom() {
    if (!this.on) return; const c = this.ensure(); if (!c) return;
    const n = c.sampleRate * .8, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5);
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = .5; s.connect(g).connect(c.destination); s.start();
  },
};


let toastT;
function toast(msg, ms = 2200) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms); }
function openModal(html, onMount) {
  const m = $('#modal'), c = $('.modal-card', m); c.innerHTML = ''; c.appendChild(typeof html === 'string' ? h(`<div>${html}</div>`) : html);
  m.hidden = false; onMount && onMount(c); return c;
}
/** تأكيد داخل الصفحة (بديل confirm الذي تمنعه بعض بيئات العرض) */
function confirmBox(msg, onYes) {
  const c = openModal(`<div class="stage" style="text-align:center"><h2>${esc(msg)}</h2><div class="row center"><button class="btn bad" data-y>نعم</button><button class="btn" data-n>إلغاء</button></div></div>`);
  $('[data-y]', c).onclick = () => { closeModal(); onYes(); }; $('[data-n]', c).onclick = closeModal;
}
function closeModal() { const m = $('#modal'); if (!m.hidden) { m.hidden = true; $('.modal-card', m).innerHTML = ''; m.onclose && m.onclose(); m.onclose = null; } }


/* ---------- احتفال ---------- */
function confetti(ms = 2200) {
  const cv = $('#confetti'), ctx = cv.getContext('2d'); const W = cv.width = innerWidth, H = cv.height = innerHeight;
  const cols = ['#ffc24d', '#2f7fe8', '#e5484d', '#1f9e6c', '#8b5cf6', '#f5a623'];
  const P = Array.from({ length: 160 }, () => ({ x: Math.random() * W, y: -20 - Math.random() * H * .5, vx: (Math.random() - .5) * 4, vy: 2 + Math.random() * 4, r: 4 + Math.random() * 6, a: Math.random() * 6, c: pick(cols) }));
  const t0 = performance.now();
  (function f(now) {
    ctx.clearRect(0, 0, W, H); const done = now - t0 > ms;
    P.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .05; p.a += .1; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * .6); ctx.restore(); });
    if (!done) requestAnimationFrame(f); else ctx.clearRect(0, 0, W, H);
  })(t0);
}


/* ---------- لوحة الحروف السداسية (مشتركة) ---------- */
const Hex = {
  neighbors(r, c, N) {
    const d = r % 2 ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]];
    return d.map(([dr, dc]) => [r + dr, c + dc]).filter(([a, b]) => a >= 0 && a < N && b >= 0 && b < N);
  },
  /** own: مصفوفة مسطحة N×N قيمها -1 أو 0 أو 1. الطرف 0 يصل العمود الأول بالأخير، والطرف 1 الصف الأول بالأخير. يعيد خلايا المسار أو null */
  winPath(own, who, N) {
    const side = who, at = (r, c) => own[r * N + c];
    const q = [], prev = new Map();
    for (let k = 0; k < N; k++) { const [r, c] = side === 0 ? [k, 0] : [0, k]; if (at(r, c) === who) { q.push([r, c]); prev.set(r * N + c, null); } }
    while (q.length) {
      const [r, c] = q.shift();
      if ((side === 0 && c === N - 1) || (side === 1 && r === N - 1)) { const p = []; let k = r * N + c; while (k !== null) { p.push(k); k = prev.get(k); } return p; }
      for (const [a, b] of Hex.neighbors(r, c, N)) if (at(a, b) === who && !prev.has(a * N + b)) { prev.set(a * N + b, r * N + c); q.push([a, b]); }
    }
    return null;
  },
  /** رسم اللوحة SVG. letters مسطحة، own مسطحة، colors [لون الطرف 0، لون الطرف 1]، win مصفوفة خلايا المسار */
  svg(letters, own, colors, N, { win = [], hot = -1, pickable = false } = {}) {
    const R = 58, W = Math.sqrt(3) * R, pad = 34, vw = W * N + W / 2 + pad * 2, vh = R * 1.5 * (N - 1) + 2 * R + pad * 2;
    const cx = (r, c) => pad + W / 2 + c * W + (r % 2 ? W / 2 : 0), cy = r => pad + R + r * R * 1.5;
    const pts = (x, y) => Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 180 * (60 * k - 30); return (x + R * Math.cos(a)).toFixed(1) + ',' + (y + R * Math.sin(a)).toFixed(1); }).join(' ');
    let cells = '';
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const k = r * N + c, o = own[k];
      cells += `<g class="hex${o >= 0 ? ' own' : ''}${win.includes(k) ? ' win' : ''}${k === hot ? ' hot' : ''}${pickable && o < 0 ? ' pick' : ''}" data-k="${k}" role="button" tabindex="${pickable && o < 0 ? 0 : -1}" aria-label="حرف ${esc(letters[k])}">
        <polygon points="${pts(cx(r, c), cy(r))}" fill="${o < 0 ? '#ffffff' : colors[o]}"/><text x="${cx(r, c)}" y="${cy(r) + 12}" text-anchor="middle">${esc(letters[k])}</text></g>`;
    }
    return `<svg viewBox="0 0 ${vw.toFixed(0)} ${vh.toFixed(0)}" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="${vw}" height="${pad}" rx="12" fill="${colors[1]}"/><rect x="0" y="${vh - pad}" width="${vw}" height="${pad}" rx="12" fill="${colors[1]}"/>
      <rect x="0" y="0" width="${pad}" height="${vh}" rx="12" fill="${colors[0]}"/><rect x="${vw - pad}" y="0" width="${pad}" height="${vh}" rx="12" fill="${colors[0]}"/>${cells}</svg>`;
  },
};

/* ثيم اللعبة الحالية: يغيّر html[data-game] ولون شريط المتصفح */
const GAME_BAR = { home: '#0a0f24', time: '#ffe2c2', letters: '#5b2d8e', buzzers: '#f2f1ff', party: '#0c111d' };
function setGameTheme(g) {
  if (!GAME_BAR[g]) g = 'home';
  document.documentElement.dataset.game = g;
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = GAME_BAR[g];
}
window.setGameTheme = setGameTheme;
