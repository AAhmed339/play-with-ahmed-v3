/* النواة: الحالة، الفرق، النقاط، التنقل، الصوت، المطابقة العربية، أدوات الواجهة */
/* يعتمد على js/lib.js */
/* ---------- الحالة والتخزين ---------- */
const TEAM_COLORS = ['#2f7fe8', '#e5484d', '#1f9e6c', '#8b5cf6', '#e07800', '#0f9fb0', '#d6409f', '#8d6e63', '#4f46e5', '#5c940d', '#c2410c', '#475569'];
const DEFAULT_NAMES = ['الأزرق', 'الأحمر', 'الأخضر', 'البنفسجي', 'البرتقالي', 'الفيروزي'];
const LIMITS = { teams: [2, 6], players: [2, 12] }; // [الأدنى، الأقصى]
const Store = {
  get(k, d) { try { const v = localStorage.getItem('pwa3:' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('pwa3:' + k, JSON.stringify(v)); } catch { } },
};
const newEntry = (mode, k) => mode === 'teams'
  ? { name: 'فريق ' + DEFAULT_NAMES[k], color: TEAM_COLORS[k], score: 0, members: [] }
  : { name: 'لاعب ' + (k + 1), color: TEAM_COLORS[k], score: 0 };

const App = {
  /* وضعان مستقلان، لكل منهما قائمته ونقاطه: فرق (2–6، لكل فريق لاعبوه) أو أفراد (2–12) */
  mode: Store.get('mode', 'teams'),
  lists: {
    teams: Store.get('teams', null) || [0, 1].map(k => newEntry('teams', k)),
    players: Store.get('players', null) || [0, 1, 2, 3].map(k => newEntry('players', k)),
  },
  get teams() { return this.lists[this.mode]; },   // «المشاركون» الحاليون — تستخدمه كل الألعاب
  get isTeams() { return this.mode === 'teams'; },
  history: [],
  turn: -1,
  init() { // ألوان المشاركين دائمًا من اللوحة الحالية حسب الترتيب
    for (const m of ['teams', 'players']) this.lists[m].forEach((t, i) => { t.color = TEAM_COLORS[i]; if (m === 'teams' && !Array.isArray(t.members)) t.members = []; });
  },
  setMode(m) { if (m === this.mode) return; this.mode = m; Store.set('mode', m); this.history = []; this.turn = -1; this.renderScores(); },
  /** اللاعب التالي داخل الفريق (يتناوب أعضاء الفريق على الإجابة). يعيد '' في وضع الأفراد أو فريق بلا أسماء */
  nextMember(i) {
    const t = this.teams[i]; if (!this.isTeams || !t || !t.members || !t.members.length) return '';
    const n = t.members[(t.ptr || 0) % t.members.length]; t.ptr = ((t.ptr || 0) + 1) % t.members.length; this.saveTeams(); return n;
  },
  /** كل أسماء الأشخاص الحاضرين (للألعاب الفردية مثل الجاسوس) */
  people() { return this.isTeams ? this.teams.flatMap(t => (t.members || []).map(n => ({ n, team: t }))) : this.teams.map(t => ({ n: t.name, team: t })); },
  cleanup: null,
  routes: {},

  saveTeams() { Store.set(this.mode, this.teams); },
  setTurn(i) { this.turn = i; this.renderScores(); },
  award(i, pts = 1, silent = false) {
    if (!this.teams[i] || !pts) return;
    this.teams[i].score += pts; this.history.push({ i, pts });
    this.saveTeams(); this.renderScores(i);
    if (!silent) toast(`${pts > 0 ? '+' : ''}${pts} ← ${this.teams[i].name}`);
  },
  undo() {
    const last = this.history.pop(); if (!last) return toast('لا يوجد ما يُتراجع عنه');
    this.teams[last.i].score -= last.pts; this.saveTeams(); this.renderScores(last.i);
    toast(`تم التراجع: ${last.pts > 0 ? '−' : '+'}${Math.abs(last.pts)} ${this.teams[last.i].name}`);
  },
  renderScores(bump = -1) {
    const sb = $('#scoreboard'); sb.innerHTML = ''; sb.classList.toggle('many', this.teams.length > 5);
    this.teams.forEach((t, i) => {
      const c = h(`<div class="chip ${i === this.turn ? 'turn' : ''} ${i === bump ? 'bump' : ''}" style="--c:${t.color}" title="${esc((t.members || []).join('، '))}">
        <span class="nm">${esc(t.name)}</span><button class="pm" aria-label="إنقاص">−</button>
        <span class="sc num">${t.score}</span><button class="pm" aria-label="زيادة">+</button></div>`);
      const [minus, plus] = $$('.pm', c);
      minus.onclick = () => this.award(i, -1, true); plus.onclick = () => this.award(i, 1, true);
      sb.appendChild(c);
    });
  },

  /* مسار عدم التكرار: يسحب عناصر لم تظهر من قبل ويحفظ ما استُخدم */
  draw(key, pool, idOf = x => x.q || x.a || JSON.stringify(x)) {
    const used = new Set(Store.get('used:' + key, []));
    let avail = pool.filter(x => !used.has(idOf(x)));
    if (!avail.length) { used.clear(); avail = pool.slice(); toast('انتهت أسئلة هذه المجموعة — بدأنا دورة جديدة بلا تكرار'); }
    const x = pick(avail); used.add(idOf(x)); Store.set('used:' + key, [...used]); return x;
  },
  remaining(key, pool, idOf = x => x.q || x.a) {
    const used = new Set(Store.get('used:' + key, [])); return pool.filter(x => !used.has(idOf(x))).length;
  },

  go(name, params = {}) {
    if (this.cleanup) { try { this.cleanup(); } catch (e) { console.error(e); } this.cleanup = null; }
    closeModal(); this.setTurn(-1);
    const view = $('#view'); view.innerHTML = '';
    const r = this.routes[name] || this.routes.home;
    setGameTheme(({ time: 'time', practice: 'time', letters: 'letters', buzzers: 'buzzers', party: 'party' })[name] || 'home');
    const res = r(view, params);
    if (typeof res === 'function') this.onLeave(res);
    if (name !== location.hash.slice(1)) history.replaceState(null, '', '#' + name);
    view.focus({ preventScroll: true }); window.scrollTo(0, 0);
  },
  // يسجل مستمعًا يُزال تلقائيًا عند مغادرة الشاشة
  listen(target, ev, fn, opts) {
    target.addEventListener(ev, fn, opts);
    const prev = this.cleanup;
    this.cleanup = () => { target.removeEventListener(ev, fn, opts); prev && prev(); };
  },
  onLeave(fn) { const prev = this.cleanup; this.cleanup = () => { fn(); prev && prev(); }; },
};

/** يحوّل صياغة «الفريق» إلى «اللاعب» في وضع الأفراد */
function U(s) {
  if (App.isTeams) return s;
  return s.replace(/الفرق الأخرى/g, 'اللاعبين الآخرين').replace(/بقية الفرق/g, 'بقية اللاعبين').replace(/كل الفرق/g, 'كل اللاعبين')
    .replace(/جميع الفرق/g, 'جميع اللاعبين').replace(/فريقين/g, 'لاعبَين').replace(/الفريق/g, 'اللاعب').replace(/فريق/g, 'لاعب')
    .replace(/الفرق/g, 'اللاعبين');
}

/* ---------- أدوات الواجهة ---------- */
/** مؤقت تنازلي دقيق مبني على الساعة الفعلية لا على عدد النبضات */
function countdown(el, seconds, { onEnd, onTick, warnAt = 5 } = {}) {
  const start = performance.now(), total = seconds * 1000; let raf, lastSec = -1, stopped = false;
  el.innerHTML = `<div class="timer"><span>${seconds}</span></div>`; const ring = el.firstChild, sp = ring.firstChild;
  const loop = now => {
    if (stopped) return;
    const left = Math.max(0, total - (now - start)), sec = Math.ceil(left / 1000);
    ring.style.setProperty('--p', left / total);
    if (sec !== lastSec) { lastSec = sec; sp.textContent = sec; ring.classList.toggle('low', sec <= warnAt); if (sec <= warnAt && sec > 0) Sound.tick(); onTick && onTick(sec); }
    if (left <= 0) { stopped = true; Sound.bad(); onEnd && onEnd(); return; }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  const ctl = { stop() { stopped = true; cancelAnimationFrame(raf); }, get left() { return Math.max(0, total - (performance.now() - start)); } };
  App.onLeave(() => ctl.stop());
  return ctl;
}

/** شاشة لعب عامة: عنوان + رجوع + تقدم */
function gameShell(view, { title, icon = '', back = 'home', meta = '' }) {
  const s = h(`<section class="stage">
    <div class="gamehead"><button class="btn ghost" data-back>→ رجوع</button><h2>${icon ? `<span class="hi">${icon}</span>` : ''}${esc(title)}</h2><span class="spacer"></span><span class="meta">${meta}</span></div>
    <div class="body"></div></section>`);
  $('[data-back]', s).onclick = () => App.go(back);
  view.appendChild(s); return { root: s, body: $('.body', s), meta: $('.meta', s) };
}

/** مدخل تحكيم: يكتب المضيف إجابة اللاعب فيحكم النظام بدقة */
function judgeBox(getAnswer, onResult, placeholder = 'اكتب إجابة اللاعب للتحقق الآلي…') {
  const w = h(`<div><div class="judge"><input type="text" autocomplete="off" placeholder="${placeholder}"><button class="btn primary">تحقّق</button></div><div class="verdict"></div></div>`);
  const inp = $('input', w), v = $('.verdict', w);
  const run = () => {
    const { a, al } = getAnswer(); const r = Ar.match(inp.value, a, al);
    if (!inp.value.trim()) return inp.focus();
    v.className = 'verdict ' + (r.level === 'exact' ? 'ok' : r.level === 'near' ? 'near' : 'bad');
    v.textContent = r.level === 'exact' ? '✔ إجابة صحيحة' : r.level === 'near' ? `≈ قريبة جدًا من «${r.target}» — احتُسبت صحيحة` : '✘ غير مطابقة';
    r.ok ? Sound.ok() : Sound.bad(); onResult(r, inp.value); inp.select();
  };
  $('button', w).onclick = run; inp.onkeydown = e => { if (e.key === 'Enter') run(); };
  return w;
}

function teamButtons(label, fn, filter = () => true) {
  const w = h(`<div class="judge"></div>`);
  if (label) w.appendChild(h(`<span class="pill">${label}</span>`));
  App.teams.forEach((t, i) => { if (!filter(i)) return; const b = h(`<button class="btn team" style="--c:${t.color}">${esc(t.name)}</button>`); b.onclick = () => fn(i, b); w.appendChild(b); });
  return w;
}

/** شاشة نهاية لعبة: تعرض الفائز بنقاط هذه اللعبة */
function endScreen(body, gained, again) {
  const max = Math.max(...gained); const winners = gained.map((g, i) => g === max && max > 0 ? i : -1).filter(i => i >= 0);
  const rows = App.teams.map((t, i) => `<tr><td style="color:${t.color};font-weight:700">${esc(t.name)}</td><td class="num">${gained[i]}</td><td class="num">${t.score}</td></tr>`).join('');
  body.innerHTML = '';
  body.appendChild(h(`<div class="card" style="text-align:center">
    <h1>${winners.length === 1 ? '🏆 ' + esc(App.teams[winners[0]].name) : winners.length ? '🤝 تعادل' : 'انتهت الجولة'}</h1>
    <table class="res"><tr><th>${U('الفريق')}</th><th>نقاط هذه اللعبة</th><th>المجموع</th></tr>${rows}</table>
    <div class="row center" style="margin-top:18px"><button class="btn primary big" data-again>جولة جديدة</button><button class="btn big" data-home>الرئيسية</button></div></div>`));
  $('[data-again]', body).onclick = again; $('[data-home]', body).onclick = () => App.go('home');
  if (winners.length) { Sound.win(); confetti(); }
}

/* ---------- ربط الشريط العلوي ---------- */
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) App.go(g.dataset.go); });
$('#btnUndo').onclick = () => App.undo();
Sound.on = Store.get('sound', true);
const syncSound = () => { $('#btnSound').textContent = Sound.on ? '🔊' : '🔇'; $('#btnSound').classList.toggle('off', !Sound.on); };
$('#btnSound').onclick = () => { Sound.on = !Sound.on; Store.set('sound', Sound.on); syncSound(); }; syncSound();
$('#btnFull').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => { });
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' && !$('#modal').dataset.lock) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').dataset.lock) closeModal(); });
document.addEventListener('pointerdown', () => Sound.ensure(), { once: true });
