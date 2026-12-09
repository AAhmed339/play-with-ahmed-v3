/* اللعب المتصل: غرفة برمز، كل لاعب يدخل من جهازه، وقائد اختياري.
   جهاز منشئ الغرفة (شاشة العرض) يشغّل محرك اللعبة ويكتب الحالة؛ البقية يرسلون طلباتهم إلى صندوق الوارد.
   الأدوار: host (منشئ الغرفة) — leader (القائد: يحكم ويوزع النقاط) — player (لاعب) */
import { connect, TS } from './net.js';
import { GAMES, GAME_ORDER, gainTable } from './online-games.js';

const COLORS = ['#2f7fe8', '#e5484d', '#1f9e6c', '#8b5cf6', '#e07800', '#0f9fb0', '#d6409f', '#8d6e63', '#4f46e5', '#5c940d', '#c2410c', '#475569'];
const TEAM_NAMES = ['الأزرق', 'الأحمر', 'الأخضر', 'البنفسجي', 'البرتقالي', 'الفيروزي'];
const Q = new URLSearchParams(location.search);
const NETKIND = Q.get('net') === 'local' ? 'local' : 'firebase';
const view = $('#view');
const arr = x => Array.isArray(x) ? x : x && typeof x === 'object' ? Object.keys(x).sort((a, b) => a - b).map(k => x[k]) : [];
const ss = { get: k => { try { return JSON.parse(sessionStorage.getItem('pwa3:' + k)); } catch { return null; } }, set: (k, v) => sessionStorage.setItem('pwa3:' + k, JSON.stringify(v)) };

let net, code = '', meta = null, state = null, players = {}, secret = null, priv = null; // priv: بيانات خاصة بهذا اللاعب (سؤال الجاسوس، كلمة الممثل)
let unsub = [], tick = null;
const me = () => net.uid;
const isHost = () => meta && meta.owner === me();
const isLeader = () => meta && meta.leader && meta.leader === me();
const leaderOn = () => !!(meta && meta.leader);

/* ============ الدخول ============ */
async function boot() {
  view.innerHTML = '<div class="card" style="text-align:center"><h2>جارٍ الاتصال…</h2></div>';
  try { net = await connect(NETKIND); }
  catch (e) { console.error(e); view.innerHTML = '<div class="card"><h2>تعذّر الاتصال</h2><p class="note">تأكد من اتصال الإنترنت ثم أعد تحميل الصفحة.</p></div>'; return; }
  net.onStatus = ok => { $('#netState').textContent = ok ? '' : 'انقطع الاتصال… يُعاد تلقائيًا'; if (ok) markOnline(); };
  const saved = ss.get('room');
  if (saved && saved.code) { const m = await net.get(saved.code + '/meta'); if (m) return enter(saved.code, m); }
  home();
}

function home() {
  view.innerHTML = '';
  const pre = (Q.get('r') || '').replace(/\D/g, '').slice(0, 5);
  view.appendChild(h(`<div class="grid four">
    <div class="card stage"><h2>دخول غرفة</h2><p class="lead">اكتب رمز الغرفة الظاهر على شاشة العرض.</p>
      <input class="codein num" inputmode="numeric" maxlength="5" placeholder="12345" value="${esc(pre)}" aria-label="رمز الغرفة">
      <button class="btn primary big" data-join>دخول</button></div>
    <div class="card stage"><h2>إنشاء غرفة</h2><p class="lead">هذا الجهاز يصبح شاشة العرض ويدير اللعبة. يُفضّل جهاز كبير أو تلفاز، ويبقى مفتوحًا طوال اللعب.</p>
      <button class="btn big" data-create>إنشاء غرفة جديدة</button></div></div>`));
  const inp = $('.codein', view);
  const go = async () => {
    const c = inp.value.replace(/\D/g, ''); if (c.length !== 5) return toast('الرمز من 5 أرقام');
    const m = await net.get(c + '/meta'); if (!m) return toast('لا توجد غرفة بهذا الرمز');
    enter(c, m);
  };
  $('[data-join]', view).onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); };
  $('[data-create]', view).onclick = createForm;
  if (pre.length === 5) inp.focus();
}

function createForm() {
  view.innerHTML = '';
  const cfg = { mode: 'teams', teams: 2, leader: 'none' };
  const card = h(`<div class="card stage"><h2>غرفة جديدة</h2>
    <div class="field"><label>طريقة اللعب</label><div class="seg" data-k="mode"><button data-v="teams" class="on">فرق</button><button data-v="players">كل لاعب لحاله</button></div></div>
    <div class="field" data-teams><label>عدد الفرق</label><div class="seg" data-k="teams">${[2, 3, 4, 5, 6].map(n => `<button data-v="${n}" class="${n === 2 ? 'on' : ''}">${n}</button>`).join('')}</div></div>
    <div class="field"><label>القائد</label><div class="seg" data-k="leader"><button data-v="none" class="on">بدون قائد — تحكيم آلي</button><button data-v="me">أنا القائد (هذا الجهاز)</button><button data-v="later">أعيّنه من اللاعبين</button></div>
      <p class="note">القائد يرى الإجابة الصحيحة، ويحكم بصح أو خطأ، ويعدّل نقاط الجميع في كل الألعاب.</p></div>
    <label class="pill"><input type="checkbox" data-play> ألعب أيضًا من هذا الجهاز</label>
    <div class="row hidden" data-me><input class="codein" style="max-width:260px;font-size:20px" maxlength="20" placeholder="اسمك"></div>
    <div class="row"><button class="btn primary big" data-go>إنشاء</button><button class="btn ghost" data-back>رجوع</button></div></div>`);
  view.appendChild(card);
  $$('.seg', card).forEach(s => s.onclick = e => { const b = e.target.closest('button'); if (!b) return; cfg[s.dataset.k] = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v; $$('button', s).forEach(x => x.classList.toggle('on', x === b)); $('[data-teams]', card).classList.toggle('hidden', cfg.mode !== 'teams'); });
  $('[data-play]', card).onchange = e => $('[data-me]', card).classList.toggle('hidden', !e.target.checked);
  $('[data-back]', card).onclick = home;
  $('[data-go]', card).onclick = async () => {
    const play = $('[data-play]', card).checked, myName = $('[data-me] input', card).value.trim();
    if (play && !myName) return toast('اكتب اسمك');
    let c = '', ok = false;
    for (let i = 0; i < 8 && !ok; i++) { c = String(10000 + rand(90000)); ok = await net.create(c, { owner: me(), createdAt: TS, leader: cfg.leader === 'me' ? me() : '' }); }
    if (!ok) return toast('تعذّر إنشاء الغرفة، حاول مجددًا');
    const teams = cfg.mode === 'teams' ? Array.from({ length: cfg.teams }, (_, i) => ({ name: 'فريق ' + TEAM_NAMES[i] })) : [];
    await net.set(c + '/state', { v: 1, mode: cfg.mode, teams, view: 'lobby', scores: {} });
    if (play) await net.set(`${c}/players/${me()}`, { name: myName, team: 0, at: TS, on: true });
    enter(c, await net.get(c + '/meta'));
  };
}

/* ============ داخل الغرفة ============ */
function enter(c, m) {
  code = c; meta = m; ss.set('room', { code });
  unsub.forEach(f => f && f()); unsub = [];
  /* الأسرار للمنشئ والقائد فقط: Firebase يلغي المستمع المرفوض نهائيًا، فنشترك فقط عند الصلاحية
     ونعيد الاشتراك إذا صار هذا الجهاز قائدًا (أو لم يعد) أثناء اللعب */
  let secOff = null, secFor = null;
  const secWatch = () => {
    const want = !!(isHost() || isLeader());
    if (want === secFor) return; secFor = want;
    if (secOff) { secOff(); secOff = null; } secret = null;
    if (want) secOff = net.on(c + '/secret', v => { secret = v; draw(); });
  };
  unsub.push(() => { if (secOff) secOff(); secOff = null; });
  unsub.push(net.on(c + '/meta', v => { if (!v) { toast('انتهت الغرفة'); return exitRoom(); } meta = v; secWatch(); draw(); }));
  unsub.push(net.on(c + '/state', v => { state = v; hostBack(); draw(); }));
  unsub.push(net.on(c + '/players', v => {
    players = v || {};
    // انقطاع الصفحة السابقة قد يصل للخادم بعد عودتنا فيضع on:false؛ نصححه ما دمنا متصلين
    const mine = players[me()]; if (mine && mine.on === false && net.online !== false) markOnline();
    if (isHost()) Engine.onPlayers(); draw();
  }));
  secWatch();
  unsub.push(net.on(`${c}/priv/${me()}`, v => { priv = v; draw(); }));
  if (isHost()) Engine.start();
  markOnline();
  net.syncClock(`${c}/clock/${me()}`).then(b => b && console.info('clock sync rtt', Math.round(b.rtt), 'ms'));
  $('#roomTag').innerHTML = `غرفة <b class="num">${esc(code)}</b>`;
  $('#btnLeave').hidden = false;
  if (!tick) tick = setInterval(updateTimers, 200);
}

/* «متصل» من جديد بعد تحديث الصفحة أو عودة الإنترنت (onDisconnect يضع on:false عند كل انقطاع) */
async function markOnline() {
  if (!code || !net) return;
  if (isHost()) { net.onDisconnect(code + '/state', { hostOff: TS }); hostBack(); }
  const p = `${code}/players/${me()}`;
  try { if (!(await net.get(p + '/name'))) return; await net.update(p, { on: true }); net.onDisconnect(p, { on: false }); } catch (e) { console.warn('online', e); }
}

/* غياب القائد: إذا أُغلقت صفحة شاشة العرض (منشئ الغرفة) تُكتب hostOff تلقائيًا، فإن لم يرجع خلال
   GRACE تُغلق الغرفة عند الجميع. وإذا انقطع القائد (لاعب جُعل قائدًا) تنتهي اللعبة الجارية للجميع.
   المهلة القصيرة تحمي من تحديث الصفحة أو انقطاع لحظي للإنترنت. */
const GRACE = 20000;
function hostBack() {
  if (!isHost() || !state || !state.hostOff || net.online === false) return;
  if (net.now() - state.hostOff > GRACE) { toast('أُغلقت الغرفة لأن شاشة القائد غابت', 4000); net.remove(code).catch(() => { }); return exitRoom(); }
  net.update(code + '/state', { hostOff: null }).catch(() => { });
}
const goneBar = document.body.appendChild(h('<div class="gonebar" role="alert" hidden></div>'));
function goneCheck() {
  let msg = '';
  if (code && state && meta) {
    if (state.hostOff && !isHost()) {
      const left = Math.ceil((GRACE - (net.now() - state.hostOff)) / 1000);
      if (left <= 0) { toast('أغلق القائد اللعبة', 4000); return exitRoom(); }
      msg = `خرج القائد — تُغلق اللعبة خلال ${left} ث إن لم يرجع`;
    } else if (meta.leader && meta.leader !== meta.owner && state.view !== 'lobby' && (players[meta.leader] || {}).on === false) msg = 'خرج القائد — تنتهي اللعبة للجميع إن لم يرجع';
  }
  goneBar.hidden = !msg; if (msg && goneBar.textContent !== msg) goneBar.textContent = msg;
}

$('#btnLeave').onclick = () => confirmBox(isHost() ? 'إغلاق الغرفة على الجميع؟' : isLeader() ? 'إنهاء اللعبة للجميع والخروج؟' : 'الخروج من الغرفة؟', async () => {
  if (isHost()) await net.remove(code);
  else { if (isLeader() && state && state.view !== 'lobby') await send('cmd', { cmd: 'stop' }); await net.remove(`${code}/players/${me()}`); }
  exitRoom();
});

/* مغادرة محلية كاملة: إلغاء كل المستمعين ومسح الحالة حتى لا يعيد حدثٌ متأخر رسم الغرفة */
function exitRoom() {
  Engine.stop();
  ss.set('room', null); unsub.forEach(f => f && f()); unsub = [];
  code = ''; meta = null; state = null; players = {}; secret = null; priv = null; lastSig = '';
  $('#roomTag').textContent = ''; $('#btnLeave').hidden = true; setGameTheme('home'); home();
}

/* المشاركون: الفرق في وضع الفرق، واللاعبون (بترتيب الدخول) في الوضع الفردي */
function parts() {
  if (!state) return [];
  if (state.mode === 'teams') return arr(state.teams).map((t, i) => ({ id: 't' + i, name: t.name, color: COLORS[i] }));
  return Object.entries(players).filter(([u]) => u !== meta.leader).sort((a, b) => (a[1].at || 0) - (b[1].at || 0)).map(([uid, p], i) => ({ id: uid, name: p.name, color: COLORS[i % COLORS.length] }));
}
const partOf = uid => { const p = players[uid]; if (!p || !state || (meta && uid === meta.leader)) return null; /* القائد يرى الإجابة فلا يلعب */ return state.mode === 'teams' ? 't' + (p.team || 0) : uid; };
const partById = id => parts().find(p => p.id === id) || { id, name: '—', color: '#999' };
const membersOf = id => Object.entries(players).filter(([u]) => partOf(u) === id).map(([u, p]) => ({ uid: u, ...p }));
const send = (type, data = {}) => net.push(code + '/inbox', { by: me(), type, at: TS, ...data });

/* ============ الرسم ============ */
let lastSig = '';
function draw() {
  if (!state || !meta) return;
  const v = state.view; setGameTheme(v === 'letters' ? 'letters' : v === 'buzz' ? 'buzzers' : v === 'game' && state.G ? (state.G.id === 'time' ? 'time' : 'party') : 'home');
  const myP = players[me()];
  if (!isHost() && !myP && !isLeader()) return joinForm();
  const sig = JSON.stringify([state, players, meta, secret, priv]); if (sig === lastSig) return; lastSig = sig;
  const keep = document.activeElement && document.activeElement.matches('input[data-keep]') ? { id: document.activeElement.dataset.keep, v: document.activeElement.value } : null;
  view.innerHTML = '';
  if (isHost()) hostView(); else if (isLeader()) leaderView(); else playerView();
  if (keep) { const el = $(`input[data-keep="${keep.id}"]`); if (el) { el.value = keep.v; el.focus(); } }
}

function joinForm() {
  if ($('[data-joinform]', view)) return;
  lastSig = '';
  const teams = state.mode === 'teams' ? arr(state.teams) : [];
  const saved = ss.get('name') || '';
  view.innerHTML = '';
  view.appendChild(h(`<div class="card stage" data-joinform style="max-width:560px;margin:0 auto"><h2>الدخول إلى الغرفة <span class="num">${esc(code)}</span></h2>
    <div class="field"><label>اسمك</label><input class="codein" style="font-size:22px" maxlength="20" value="${esc(saved)}" data-name></div>
    ${teams.length ? `<div class="field"><label>فريقك</label><div class="seg" data-team>${teams.map((t, i) => `<button data-v="${i}" style="color:${COLORS[i]}">${esc(t.name)}</button>`).join('')}</div></div>` : ''}
    <button class="btn primary big" data-ok>دخول</button><button class="btn ghost" data-out>رمز آخر</button></div>`));
  let team = -1;
  const seg = $('[data-team]', view); if (seg) seg.onclick = e => { const b = e.target.closest('button'); if (!b) return; team = +b.dataset.v; $$('button', seg).forEach(x => x.classList.toggle('on', x === b)); };
  $('[data-out]', view).onclick = () => { ss.set('room', null); unsub.forEach(f => f && f()); unsub = []; home(); };
  $('[data-ok]', view).onclick = async () => {
    const name = $('[data-name]', view).value.trim(); if (!name) return toast('اكتب اسمك');
    if (teams.length && team < 0) return toast('اختر فريقك');
    if (Object.entries(players).some(([u, p]) => u !== me() && Ar.core(p.name) === Ar.core(name))) return toast('الاسم مستخدم، اختر اسمًا آخر');
    ss.set('name', name);
    await net.set(`${code}/players/${me()}`, { name, team: Math.max(0, team), at: TS, on: true });
    net.onDisconnect(`${code}/players/${me()}`, { on: false });
  };
}

function scoreList(editable) {
  const ps = parts(), sc = state.scores || {};
  const w = h(`<div class="scores">${ps.map(p => `<div class="chip" style="--c:${p.color}"><span class="nm">${esc(p.name)}</span>
    ${editable ? `<button class="pm" data-adj="${esc(p.id)}" data-d="-1" aria-label="إنقاص">−</button>` : ''}<span class="sc num">${sc[p.id] || 0}</span>
    ${editable ? `<button class="pm" data-adj="${esc(p.id)}" data-d="1" aria-label="زيادة">+</button>` : ''}</div>`).join('')}</div>`);
  $$('[data-adj]', w).forEach(b => b.onclick = () => act('adjust', { p: b.dataset.adj, d: +b.dataset.d }));
  return w;
}
/** أوامر الإدارة: المنشئ ينفذها مباشرة، والقائد يرسلها للمحرك */
function act(type, data = {}) { if (isHost()) Engine.cmd(me(), type, data); else send('cmd', { cmd: type, ...data }); }

function playersPanel(host) {
  const ps = Object.entries(players).sort((a, b) => (a[1].at || 0) - (b[1].at || 0));
  const w = h(`<div class="card"><h3 style="margin-top:0">الحاضرون (${ps.length})</h3><div class="plist"></div></div>`);
  const L = $('.plist', w);
  if (!ps.length) L.appendChild(h('<p class="note">لا أحد بعد. اطلب من اللاعبين فتح الصفحة نفسها وكتابة الرمز.</p>'));
  for (const [uid, p] of ps) {
    const part = partById(partOf(uid));
    const row = h(`<div class="prow"><i style="background:${part.color}"></i><b>${esc(p.name)}</b>${state.mode === 'teams' ? `<small>${esc(part.name)}</small>` : ''}
      ${p.on === false ? '<small class="off">غير متصل</small>' : ''}${meta.leader === uid ? '<span class="pill">القائد</span>' : ''}<span class="spacer"></span></div>`);
    if (host) {
      if (meta.leader !== uid) { const b = h('<button class="btn">اجعله القائد</button>'); b.onclick = () => net.update(code + '/meta', { leader: uid }); row.appendChild(b); }
      if (uid !== me()) { const x = h('<button class="btn ghost" aria-label="إخراج">✕</button>'); x.onclick = () => confirmBox(`إخراج ${p.name}؟`, () => net.remove(`${code}/players/${uid}`)); row.appendChild(x); }
    }
    L.appendChild(row);
  }
  if (host) {
    const r = h(`<div class="row" style="margin-top:10px">${!players[me()] ? '<button class="btn primary" data-meplay>🎮 ألعب من هذا الجهاز</button>' : ''}${meta.leader ? '<button class="btn" data-noleader>إلغاء القائد (تحكيم آلي)</button>' : ''}${meta.leader !== me() ? '<button class="btn" data-meleader>أنا القائد</button>' : ''}</div>`);
    const a = $('[data-noleader]', r); if (a) a.onclick = () => net.update(code + '/meta', { leader: '' });
    const b = $('[data-meleader]', r); if (b) b.onclick = () => net.update(code + '/meta', { leader: me() });
    const p = $('[data-meplay]', r); if (p) p.onclick = hostJoinBox;
    w.appendChild(r);
  }
  return w;
}

/* المنشئ ينضم لاعبًا من جهاز العرض نفسه (مفيد إذا أنشأ الغرفة من جواله) */
function hostJoinBox() {
  const teams = state.mode === 'teams' ? arr(state.teams) : [];
  let team = teams.length ? 0 : -1;
  const c = openModal(`<h2 style="margin-top:0">ألعب من هذا الجهاز</h2>
    <div class="field"><label>اسمك</label><input class="codein" style="font-size:22px" maxlength="20" value="${esc(ss.get('name') || '')}" data-name></div>
    ${teams.length ? `<div class="field"><label>فريقك</label><div class="seg" data-team>${teams.map((t, i) => `<button data-v="${i}" class="${i === 0 ? 'on' : ''}" style="color:${COLORS[i]}">${esc(t.name)}</button>`).join('')}</div></div>` : ''}
    <div class="row" style="margin-top:12px"><button class="btn primary big" data-ok>دخول</button><button class="btn ghost" data-x>إلغاء</button></div>`);
  const seg = $('[data-team]', c); if (seg) seg.onclick = e => { const b = e.target.closest('button'); if (!b) return; team = +b.dataset.v; $$('button', seg).forEach(x => x.classList.toggle('on', x === b)); };
  $('[data-x]', c).onclick = closeModal;
  $('[data-ok]', c).onclick = async () => {
    const name = $('[data-name]', c).value.trim(); if (!name) return toast('اكتب اسمك');
    if (Object.entries(players).some(([u, p]) => u !== me() && Ar.core(p.name) === Ar.core(name))) return toast('الاسم مستخدم، اختر اسمًا آخر');
    ss.set('name', name); closeModal();
    await net.set(`${code}/players/${me()}`, { name, team: Math.max(0, team), at: TS, on: true });
    net.onDisconnect(`${code}/players/${me()}`, { on: false });
  };
}

const LCFG = { sel: 'letters', letters: { N: 5, secs: 15 }, buzz: { withQ: 1, secs: 15 } }; // إعدادات الردهة تبقى بين إعادات الرسم

/* ============ الردهة: اختيار اللعبة وإعداداتها ============ */
const BUILTIN = {
  letters: { name: 'لعبة الحروف', short: 'لوحة سداسية ودوري وأسرع ضغطة', icon: 'letters', min: 2,
    rules: () => `${parts().length > 2 ? `دوري: كل ${state.mode === 'teams' ? 'فريق' : 'لاعب'} يواجه الجميع — ${(n => `${n} ${n <= 10 ? 'مباريات' : 'مباراة'}`)(parts().length * (parts().length - 1) / 2)}.` : 'مباراة بين طرفين.'} أسرع ضغطة تجاوب، وإن أخطأت تنتقل الفرصة للطرف الآخر.`,
    fields: () => [{ k: 'N', label: 'حجم اللوحة', def: 5, opts: [[5, '5×5'], [4, '4×4 سريعة']] }, { k: 'secs', label: 'مهلة الإجابة', def: 15, opts: [[10, '10 ث'], [15, '15 ث'], [25, '25 ث']] }],
    start: cfg => Engine.cmd(me(), 'startLetters', cfg) },
  buzz: { name: 'تحدي الأزرار', short: 'أسرع ضغطة من الجوال', icon: 'buzzers', min: 2,
    rules: () => `كل لاعب يضغط زر جواله عند ظهور الضوء الأخضر. الزمن يُقاس داخل كل جوال من لحظة ظهور الأخضر عنده، فلا يظلم بطء الإنترنت أحدًا. الضغط قبل الأخضر يُقصي من الجولة.${state.mode === 'teams' ? ' أسرع لاعب من كل فريق يمثّل فريقه.' : ''}`,
    fields: () => [{ k: 'withQ', label: 'نوع الجولة', def: 1, opts: [[1, 'مع سؤال: الأسرع يجيب'], [0, 'سرعة فقط: الأسرع يأخذ النقطة']] }, { k: 'secs', label: 'مهلة الإجابة', def: 15, opts: [[10, '10 ث'], [15, '15 ث'], [25, '25 ث']] }],
    start: cfg => Engine.cmd(me(), 'startBuzz', cfg) },
};
const gameDef = id => BUILTIN[id] || GAMES[id];
function lobbyGames() {
  const ids = ['letters', 'buzz', ...GAME_ORDER], sel = LCFG.sel, g = gameDef(sel);
  const w = h(`<div class="card stage"><h2 style="margin:0">اختر لعبة</h2>
    <div class="gpick">${ids.map(id => { const d = gameDef(id); return `<button class="gtile ${id === sel ? 'on' : ''}" data-id="${id}"><span class="ic">${ICONS[d.icon || id] || ''}</span><b>${esc(d.name)}</b></button>`; }).join('')}</div>
    <div class="gset"><h3 style="margin:0">${esc(g.name)}</h3><p class="note">${esc(typeof g.rules === 'function' ? g.rules() : g.rules)}</p><div class="row" data-f></div>
      <div class="row"><button class="btn primary big" data-start>ابدأ ${esc(g.name)}</button></div></div></div>`);
  $$('[data-id]', w).forEach(b => b.onclick = () => { LCFG.sel = b.dataset.id; lastSig = ''; draw(); });
  const cfg = LCFG[sel] = LCFG[sel] || {};
  for (const f of g.fields()) {
    if (cfg[f.k] === undefined) cfg[f.k] = f.def;
    const el = h(`<div class="field"><label>${f.label}</label>${segH(f.k, f.opts, cfg[f.k])}</div>`);
    $('.seg', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; const v = b.dataset.v; cfg[f.k] = isNaN(+v) ? v : +v; $$('button', el).forEach(x => x.classList.toggle('on', x === b)); };
    $('[data-f]', w).appendChild(el);
  }
  $('[data-start]', w).onclick = () => {
    // نعدّ اللاعبين الداخلين فعلًا (الفرق الفارغة لا تُحسب)، حتى لا تبدأ لعبة لا يستطيع أحد اللعب فيها
    const inPlay = Object.keys(players).filter(u => partOf(u) && players[u].on !== false);
    // لعبة الحروف وحدها تحتاج طرفين فعليين (مباراة)، وبقية الألعاب يكفيها عدد اللاعبين ولو كانوا في فريق واحد
    const need = g.min || 1, sides = new Set(inPlay.map(partOf)).size;
    const block = msg => { const c = openModal(`<div class="stage" style="text-align:center"><h2 style="margin:0">ما بدأت اللعبة</h2><p style="font-size:18px">${msg}</p><div class="row center"><button class="btn primary big" data-okb>تمام</button></div></div>`); $('[data-okb]', c).onclick = closeModal; };
    if (!inPlay.length) return block('ما دخل أي لاعب بعد. افتحوا الرابط من الجوالات واكتبوا الرمز، أو اضغط «🎮 ألعب من هذا الجهاز» في قائمة الحاضرين.');
    if (sel === 'letters' && sides < 2) return block(state.mode === 'teams' ? 'لعبة الحروف مباراة بين فريقين: نحتاج لاعبًا واحدًا على الأقل في كل فريق.' : 'لعبة الحروف مباراة: نحتاج لاعبَين على الأقل.');
    if (inPlay.length < need) return block(`هذه اللعبة تحتاج ${need} لاعبين على الأقل، والداخلين الآن ${inPlay.length}.`);
    if (sel === 'mafia' && state.mode !== 'players') return block('المافيا أدوار فردية وليست فرقًا؛ أنشئ غرفة بطريقة «أفراد».');
    if (sel === 'mafia' && (inPlay.length < 5 || inPlay.length > 20)) return block('المافيا تحتاج 5–20 لاعبًا، القائد خارج العدد.');
    if (sel === 'guess' && sides !== 2) return block('وش صورتي؟ تحتاج طرفين فقط: لاعبين أو فريقين.');
    if (sel === 'bomb' && cfg.min >= cfg.max) return toast('أقل مدة يجب أن تكون أصغر من أطول مدة');
    if (BUILTIN[sel]) BUILTIN[sel].start({ ...cfg }); else Engine.cmd(me(), 'startGame', { id: sel, cfg: { ...cfg } });
  };
  return w;
}

/* ============ شاشات الألعاب العامة ============ */
function viewCtx(control) {
  return {
    state, G: state.G, secret: isLeader() ? secret : null, priv, me: me(), myPart: partOf(me()), teams: state.mode === 'teams', control,
    parts, partOf, partById, nameOf: nameOf_, now: () => net.now(),
    act, send, redraw: () => { lastSig = ''; draw(); },
  };
}
function gameScreen(big, control) {
  const G = state.G, g = GAMES[G.id], V = viewCtx(control);
  const w = h(`<div class="gwrap ${big ? 'big' : ''}"></div>`);
  if (G.phase === 'end') w.appendChild(gainTable(V)); else w.appendChild(g.screen(V));
  if (control) {
    const bar = h(`<div class="ctrl card"><div class="row center"></div></div>`), r = $('.row', bar);
    const list = G.phase === 'end' ? [['العب مرة أخرى', 'primary big', 'again'], ['العودة للغرفة', '', 'stop']] : [...g.ctrl(V), ['إنهاء اللعبة', 'ghost', 'stop']];
    for (const [label, cls, type, data, color] of list) { const b = h(`<button class="btn ${cls}" ${color ? `style="--c:${color}"` : ''}>${label}</button>`); b.onclick = () => type === 'stop' ? confirmBox('إنهاء اللعبة والعودة للغرفة؟', () => act('stop')) : act(type, data); r.appendChild(b); }
    if (g.note && G.phase !== 'end') bar.appendChild(h(`<p class="note" style="text-align:center;margin:0">${esc(g.note)}</p>`));
    w.appendChild(bar);
  }
  return w;
}
function gameMine() { const G = state.G; if (!G || G.phase === 'end') return h('<div></div>'); return GAMES[G.id].mine(viewCtx(false)); }
const segH = (k, opts, cur) => `<div class="seg" data-k="${k}">${opts.map(([v, t]) => `<button data-v="${v}" class="${v === cur ? 'on' : ''}">${t}</button>`).join('')}</div>`;
function hostView() {
  const url = location.origin + location.pathname + '?r=' + code + (NETKIND === 'local' ? '&net=local' : '');
  const top = h(`<div class="roomhead card ${state.view === 'lobby' ? '' : 'compact'}"><div><div class="note">ادخلوا من جوالاتكم على</div><b class="url">${esc(location.host + location.pathname)}</b><div class="note">ثم اكتبوا الرمز</div></div>
    <div class="bigcode num">${esc(code)}</div><div class="row"><button class="btn" data-copy>نسخ رابط الدخول</button></div></div>`);
  $('[data-copy]', top).onclick = () => navigator.clipboard?.writeText(url).then(() => toast('تم نسخ الرابط')).catch(() => toast(url));
  view.appendChild(top);
  view.appendChild(scoreList(true));
  if (state.view === 'lobby') {
    const g = h(`<div class="lobby"></div>`);
    g.appendChild(playersPanel(true));
    g.appendChild(lobbyGames());
    view.appendChild(g);
  } else if (state.view === 'game') {
    if (partOf(me())) view.appendChild(gameMine());
    view.appendChild(gameScreen(true, true));
    view.appendChild(playersPanel(true));
  }
  if (state.view === 'letters') {
    view.appendChild(lettersScreen({ big: true, control: true }));
    if (players[me()]) view.appendChild(myControls());
    view.appendChild(playersPanel(true));
  } else if (state.view === 'buzz') {
    if (partOf(me())) view.appendChild(myBuzz());
    view.appendChild(buzzScreen({ big: true, control: true }));
    view.appendChild(playersPanel(true));
  }
}

function leaderView() {
  view.appendChild(h(`<div class="row"><span class="pill">أنت القائد</span><span class="note">تحكم بالنقاط والتحكيم من هنا</span></div>`));
  view.appendChild(scoreList(true));
  if (state.view === 'letters') view.appendChild(lettersScreen({ big: false, control: true }));
  else if (state.view === 'buzz') view.appendChild(buzzScreen({ big: false, control: true }));
  else if (state.view === 'game') view.appendChild(gameScreen(false, true));
  else view.appendChild(h(`<div class="card"><h2>بانتظار بدء اللعبة من شاشة العرض</h2></div>`));
  view.appendChild(playersPanel(false));
}

function playerView() {
  const p = players[me()], part = partById(partOf(me()));
  view.appendChild(h(`<div class="mebar" style="--c:${part.color}"><b>${esc(p.name)}</b>${state.mode === 'teams' ? `<span>${esc(part.name)}</span>` : ''}<span class="spacer"></span><span class="sc num">${(state.scores || {})[part.id] || 0}</span></div>`));
  if (state.view === 'letters') { view.appendChild(myControls()); view.appendChild(lettersScreen({ big: false, control: false })); }
  else if (state.view === 'buzz') { view.appendChild(myBuzz()); view.appendChild(buzzScreen({ big: false, control: false })); }
  else if (state.view === 'game') { view.appendChild(gameScreen(false, false)); view.appendChild(gameMine()); } // في الجوال: السؤال أولًا ثم أدوات الإجابة
  else view.appendChild(h(`<div class="card" style="text-align:center"><h2>أنت داخل ✓</h2><p class="lead">انتظر حتى تبدأ اللعبة على شاشة العرض.</p></div>`));
  view.appendChild(scoreList(false));
}

/* ============ لعبة الحروف — الواجهة ============ */
const PH = { pick: 'اختيار حرف', read: 'اقرأوا السؤال', buzz: 'اضغطوا الزر!', answer: 'إجابة', steal: 'فرصة للطرف الآخر', reveal: 'النتيجة', won: 'فوز!', done: 'نهاية الدوري' };
function lettersScreen({ big, control }) {
  const L = state.L; const N = L.N, sides = arr(L.sides).map(partById), colors = sides.map(s => s.color);
  const mySide = arr(L.sides).indexOf(partOf(me()));
  const w = h(`<div class="stage lettersOnline ${big ? 'big' : ''}"></div>`);
  if (L.phase === 'done') return leagueEnd(w, control);
  const league = arr(L.league);
  w.appendChild(h(`<div class="vs"><b style="color:${colors[0]}">${esc(sides[0].name)}</b><small>↔ يمين ويسار</small><span>ضد</span><b style="color:${colors[1]}">${esc(sides[1].name)}</b><small>↕ أعلى وأسفل</small>
    ${league.length > 1 ? `<span class="pill">مباراة ${L.cur + 1} من ${league.length}</span>` : ''}</div>`));
  const banner = phaseText(L, sides, mySide);
  w.appendChild(h(`<div class="phase ph-${L.phase}"><span>${banner}</span><span class="tleft num" data-deadline="${L.deadline || 0}"></span></div>`));
  const canPick = L.phase === 'pick' && (mySide === L.picker || control);
  const board = h(`<div class="hexwrap">${Hex.svg(arr(L.letters), arr(L.own), colors, N, { win: arr(L.win), hot: ['read', 'buzz', 'answer', 'steal', 'reveal'].includes(L.phase) ? L.cell : -1, pickable: canPick })}</div>`);
  if (canPick) $$('.hex.pick', board).forEach(g => { const f = () => { if (isHost()) Engine.cmd(me(), 'pick', { k: +g.dataset.k }); else if (control) act('pick', { k: +g.dataset.k }); else send('pick', { k: +g.dataset.k }); }; g.onclick = f; g.onkeydown = e => { if (e.key === 'Enter') f(); }; });
  if (L.q && L.phase !== 'pick' && L.phase !== 'won') {
    w.appendChild(h(`<div class="card qbox"><span class="meta">حرف «${esc(L.letter)}»</span>${esc(L.q)}</div>`));
  }
  if (L.last && ['answer', 'steal', 'reveal'].includes(L.phase)) { const wt = L.last.ok === 'wait'; w.appendChild(h(`<div class="verdict ${wt ? 'near' : L.last.ok ? 'ok' : 'bad'}">${esc(L.last.name)}: «${esc(L.last.text || '—')}» ${wt ? '— بانتظار حكم القائد' : L.last.ok ? '✔' : '✘'}</div>`)); }
  if (L.phase === 'reveal' && L.reveal) w.appendChild(h(`<div class="answer">${esc(L.reveal)}</div>`));
  const bz = arr(L.buzzes); if (bz.length && ['answer', 'steal', 'reveal'].includes(L.phase)) w.appendChild(h(`<div class="buzzlist">${bz.map((b, i) => `<span class="pill">${i + 1}. ${esc(b.name)} ${i ? `<small class="num">+${b.ms} ms</small>` : ''}</span>`).join('')}</div>`));
  if (control) w.appendChild(controlBar(L));
  w.appendChild(board);
  if (L.phase === 'won') {
    const winner = sides[L.wside];
    w.insertBefore(h(`<div class="card" style="text-align:center"><h1>🏆 ${esc(winner.name)}</h1><p class="lead">${league.length > 1 ? 'فاز بالمباراة' : 'فاز باللوحة'}</p></div>`), w.children[2]);
  }
  if (league.length > 1) w.appendChild(leagueTable(league));
  return w;
}
function phaseText(L, sides, mySide) {
  const sn = i => `<b style="color:${sides[i].color}">${esc(sides[i].name)}</b>`;
  switch (L.phase) {
    case 'pick': return `يختار الحرف: ${sn(L.picker)}${mySide === L.picker ? ' — اضغط حرفًا من اللوحة' : ''}`;
    case 'read': return 'استعدوا… الزر يفتح بعد لحظة';
    case 'buzz': return 'الزر مفتوح — أسرع ضغطة تجاوب';
    case 'answer': return `يجيب: <b>${esc((players[L.ans?.uid] || {}).name || '')}</b> (${sn(L.ans.side)})`;
    case 'steal': return `فرصة ${sn(L.ans.side)}: أي لاعب منهم يكتب الإجابة`;
    case 'reveal': return L.gain >= 0 ? `الخلية لـ ${sn(L.gain)}` : 'لم يُجب أحد — الخلية تبقى مفتوحة';
    case 'won': return `فاز ${sn(L.wside)}`;
    default: return '';
  }
}
function controlBar(L) {
  const w = h(`<div class="ctrl card"></div>`);
  if (isLeader() && secret && secret.a && ['read', 'buzz', 'answer', 'steal'].includes(L.phase)) w.appendChild(h(`<div class="secret">الإجابة: <b>${esc(secret.a)}</b>${arr(secret.al).length ? ` <small>(${esc(arr(secret.al).join('، '))})</small>` : ''}</div>`));
  const r = h(`<div class="row center"></div>`);
  const btn = (label, cls, type, data) => { const b = h(`<button class="btn ${cls}">${label}</button>`); b.onclick = () => act(type, data); r.appendChild(b); };
  if (['answer', 'steal'].includes(L.phase)) { btn('صحيح ✔', 'ok', 'judge', { ok: true }); btn('خطأ ✘', 'bad', 'judge', { ok: false }); }
  if (['read', 'buzz', 'answer', 'steal'].includes(L.phase)) {
    arr(L.sides).forEach((id, i) => { const p = partById(id); const b = h(`<button class="btn team" style="--c:${p.color}">الخلية لـ${esc(p.name)} ✔</button>`); b.onclick = () => act('give', { side: i }); r.appendChild(b); });
    btn('سؤال آخر', '', 'skip'); btn('إظهار الإجابة', 'ghost', 'reveal'); }
  if (L.phase === 'won') btn(L.cur + 1 < arr(L.league).length ? 'المباراة التالية' : 'النتيجة النهائية', 'primary', 'next');
  btn('إنهاء اللعبة', 'ghost', 'stop');
  w.appendChild(r);
  if (leaderOn() && ['answer', 'steal'].includes(L.phase)) w.appendChild(h(`<p class="note" style="text-align:center">${L.sugg ? `اقتراح التحكيم الآلي: ${L.sugg === 'ok' ? 'صحيحة' : L.sugg === 'near' ? 'قريبة' : 'غير مطابقة'}` : 'يمكن الحكم على إجابة شفهية مباشرة.'}</p>`));
  return w;
}
function leagueTable(league) {
  const ps = parts(), wins = {}; league.forEach(m => { if (m.w) wins[m.w] = (wins[m.w] || 0) + 1; });
  const rows = ps.slice().sort((a, b) => (wins[b.id] || 0) - (wins[a.id] || 0)).map(p => `<tr><td style="color:${p.color};font-weight:700">${esc(p.name)}</td><td class="num">${wins[p.id] || 0}</td><td class="num">${league.filter(m => (m.a === p.id || m.b === p.id) && m.w).length}</td></tr>`).join('');
  return h(`<details class="card" open><summary><b>جدول الدوري</b></summary><table class="res"><tr><th>المشارك</th><th>فوز</th><th>لعب</th></tr>${rows}</table>
    <p class="note">${league.map((m, i) => `${i + 1}) ${esc(partById(m.a).name)} × ${esc(partById(m.b).name)}${m.w ? ' ← ' + esc(partById(m.w).name) : ''}`).join(' · ')}</p></details>`);
}
function leagueEnd(w, control) {
  const league = arr(state.L.league);
  w.appendChild(h(`<div class="card" style="text-align:center"><h1>🏆 انتهى الدوري</h1></div>`));
  w.appendChild(leagueTable(league));
  if (control) { const b = h(`<div class="row center"><button class="btn primary big">العودة للغرفة</button></div>`); $('button', b).onclick = () => act('stop'); w.appendChild(b); }
  if (!w.dataset.c) { w.dataset.c = 1; setTimeout(() => confetti(), 50); }
  return w;
}

/** أدوات اللاعب في جهازه: زر الضغط وحقل الإجابة */
function myControls() {
  const L = state.L, w = h(`<div class="mine"></div>`); if (!L) return w;
  const mySide = arr(L.sides).indexOf(partOf(me()));
  if (mySide < 0) { w.appendChild(h(`<p class="lead" style="text-align:center">تتفرج على هذه المباراة 👀</p>`)); return w; }
  const locked = (L.locked || {})[me()];
  if (['read', 'buzz'].includes(L.phase)) {
    const pressed = !!(L.pressed || {})[me()];
    const b = h(`<button class="bigbuzz ${L.phase === 'buzz' && !locked && !pressed ? 'live' : ''}" ${L.phase !== 'buzz' || locked || pressed ? 'disabled' : ''}>${locked ? 'ضغطت مبكرًا' : pressed ? 'تم ✓' : L.phase === 'read' ? 'استعد…' : 'اضغط!'}</button>`);
    b.addEventListener('pointerdown', e => {
      e.preventDefault(); if (b.disabled) return; b.disabled = true; b.textContent = 'تم ✓'; b.classList.remove('live');
      navigator.vibrate?.(40); Sound.tone(660, .12, 'square', .12);
      net.set(`${code}/buzz/${me()}`, { t: TS, q: L.qid });
    });
    w.appendChild(b);
  }
  const mine = (L.phase === 'answer' && L.ans?.uid === me()) || (L.phase === 'steal' && L.ans?.side === mySide);
  if (mine) {
    const f = h(`<div class="judge"><input type="text" data-keep="ans" autocomplete="off" placeholder="اكتب إجابتك هنا" enterkeyhint="send"><button class="btn primary">أرسل</button></div>`);
    const inp = $('input', f), go = () => { const t = inp.value.trim(); if (!t) return; send('answer', { text: t, qid: L.qid }); inp.value = ''; inp.disabled = true; };
    $('button', f).onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); };
    w.appendChild(h(`<p class="lead" style="text-align:center;margin:0">${L.phase === 'answer' ? 'دورك! اكتب الإجابة' : 'فرصتكم! أي واحد منكم يكتب الإجابة'}${leaderOn() ? ' أو قلها للقائد' : ''}</p>`));
    w.appendChild(f); setTimeout(() => inp.focus(), 30);
  }
  return w;
}

/* ============ تحدي الأزرار — الواجهة ============ */
const Lit = { rid: '', at: 0, timer: 0 };   // لحظة ظهور الأخضر في هذا الجهاز (بخط زمن performance)
const Mine = { rid: '', rt: null };          // ضغطتي في الجولة الحالية
function armLight(B) {
  if (!B || !B.rid || Lit.rid === B.rid) return;
  Lit.rid = B.rid; Lit.at = 0; clearTimeout(Lit.timer);
  if (!['wait', 'go'].includes(B.phase)) return;
  const ms = B.goAt - net.now();
  if (ms <= 0) { Lit.at = performance.now() + ms; return; } // دخل متأخرًا والضوء مضاء
  Lit.timer = setTimeout(() => {
    let done = false;
    const fire = t => { if (done || Lit.rid !== B.rid) return; done = true; Lit.at = t; Sound.go(); lastSig = ''; draw(); };
    requestAnimationFrame(fire);                    // لحظة رسم الإطار الفعلية
    setTimeout(() => fire(performance.now()), 60);  // احتياط إن كانت الصفحة في الخلفية
  }, ms);
}
const litNow = B => Lit.rid === B.rid && Lit.at > 0;
function pressBuzz(e, B) {
  if (Mine.rid === B.rid || !['wait', 'go'].includes(B.phase)) return;
  const rt = litNow(B) ? Math.max(0, e.timeStamp - Lit.at) : -1;
  Mine.rid = B.rid; Mine.rt = rt;
  net.set(`${code}/buzz/${me()}`, { t: TS, q: B.rid, rt: Math.round(rt * 10) / 10 });
  if (rt < 0) Sound.bad(); else Sound.tone(660, .12, 'square', .12);
  navigator.vibrate?.(rt < 0 ? [60, 40, 60] : 40);
  lastSig = ''; draw();
}
const fmtS = ms => (ms / 1000).toFixed(3) + ' ث';

function myBuzz() {
  const B = state.B, w = h(`<div class="mine"></div>`);
  if (!B || !partOf(me())) return w;
  armLight(B);
  if (['wait', 'go'].includes(B.phase)) {
    const done = Mine.rid === B.rid, lit = litNow(B);
    const label = done ? (Mine.rt < 0 ? 'مبكر! ✘' : fmtS(Mine.rt)) : lit ? 'اضغط!' : 'انتظر الأخضر';
    const b = h(`<button class="bigbuzz ${done ? (Mine.rt < 0 ? 'foul' : 'done') : lit ? 'live go' : 'armed'}" ${done ? 'disabled' : ''}>${label}</button>`);
    b.addEventListener('pointerdown', e => { e.preventDefault(); pressBuzz(e, B); });
    w.appendChild(b);
    if (!done && !lit) w.appendChild(h(`<p class="note" style="margin:0">لا تضغط قبل أن يتحول الزر إلى الأخضر</p>`));
  } else if (B.phase === 'idle') w.appendChild(h(`<p class="lead" style="text-align:center">استعد… الجولة تبدأ من شاشة العرض</p>`));
  const c = arr(B.queue)[B.qi];
  if (B.phase === 'answer' && B.withQ && c && c.uid === me()) {
    w.appendChild(h(`<p class="lead" style="text-align:center;margin:0">أنت الأسرع! اكتب الإجابة${leaderOn() ? ' أو قلها للقائد' : ''}</p>`));
    const f = h(`<div class="judge"><input type="text" data-keep="bans" autocomplete="off" placeholder="إجابتك" enterkeyhint="send"><button class="btn primary">أرسل</button></div>`);
    const inp = $('input', f), go = () => { const t = inp.value.trim(); if (!t) return; send('answer', { text: t, qid: B.rid }); inp.value = ''; inp.disabled = true; };
    $('button', f).onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); };
    w.appendChild(f); setTimeout(() => inp.focus(), 30);
  }
  return w;
}

function buzzScreen({ big, control }) {
  const B = state.B; armLight(B);
  const lit = litNow(B), live = ['wait', 'go'].includes(B.phase);
  const w = h(`<div class="stage buzzOnline ${big ? 'big' : ''}"></div>`);
  const c = arr(B.queue)[B.qi], cp = c ? partById(c.part) : null;
  const win = B.win ? partById(B.win) : null;
  const text = {
    idle: control ? 'اضغط «جولة جديدة» للبدء' : 'بانتظار بدء الجولة',
    wait: 'استعدوا… لا تضغطوا قبل الأخضر', go: 'استعدوا… لا تضغطوا قبل الأخضر',
    answer: c ? `يجيب: <b>${esc(nameOf_(c.uid))}</b>${state.mode === 'teams' ? ` (<b style="color:${cp.color}">${esc(cp.name)}</b>)` : ''}` : '',
    result: win ? `نقطة لـ <b style="color:${win.color}">${esc(win.name)}</b> 🎉` : esc(B.msg || ''),
  }[B.phase];
  w.appendChild(h(`<div class="row center"><span class="pill">الجولة <b class="num">${B.n || 0}</b></span></div>`));
  if ((big || control) && (live || B.phase === 'idle')) w.appendChild(h(`<div class="light ${live ? (lit ? 'go' : 'wait') : ''}"></div>`));
  w.appendChild(h(`<div class="phase ph-${live && lit ? 'buzz' : B.phase}"><span>${live && lit ? 'اضغطوا الآن!' : text}</span><span class="tleft num" data-deadline="${B.phase === 'answer' ? B.deadline : 0}"></span></div>`));
  if (B.q && (lit || ['answer', 'result'].includes(B.phase))) w.appendChild(h(`<div class="card qbox">${esc(B.q)}</div>`));
  if (B.last && ['answer', 'result'].includes(B.phase)) { const wt = B.last.ok === 'wait'; w.appendChild(h(`<div class="verdict ${wt ? 'near' : B.last.ok ? 'ok' : 'bad'}">${esc(B.last.name)}: «${esc(B.last.text || '—')}» ${wt ? '— بانتظار حكم القائد' : B.last.ok ? '✔' : '✘'}</div>`)); }
  if (B.reveal) w.appendChild(h(`<div class="answer">${esc(B.reveal)}</div>`));
  // جدول الضغطات
  const rows = Object.entries(B.res || {}).map(([u, r]) => ({ u, ...r })).sort((a, b) => (a.foul ? 1 : 0) - (b.foul ? 1 : 0) || a.rt - b.rt);
  if (rows.length) {
    const first = rows.find(r => !r.foul), out = new Set(arr(B.queue).slice(0, B.qi).map(x => x.uid));
    let k = 0;
    w.appendChild(h(`<div class="blist">${rows.map(r => { const p = partById(partOf(r.u)); if (!r.foul) k++;
      return `<div class="brow ${r.foul ? 'foul' : ''} ${c && c.uid === r.u && B.phase === 'answer' ? 'now' : ''} ${out.has(r.u) ? 'out' : ''}" style="--c:${p.color}">
        <span class="rk num">${r.foul ? '✘' : k}</span><b>${esc(nameOf_(r.u))}</b>${state.mode === 'teams' ? `<small>${esc(p.name)}</small>` : ''}<span class="spacer"></span>
        <span class="num">${r.foul ? 'مبكر' : fmtS(r.rt)}</span>${!r.foul && r !== first ? `<small class="num">+${Math.round(r.rt - first.rt)} ms</small>` : ''}</div>`; }).join('')}</div>`));
  }
  if (control) {
    const bar = h(`<div class="ctrl card"></div>`);
    if (isLeader() && secret && secret.a && B.withQ && ['wait', 'go', 'answer'].includes(B.phase)) bar.appendChild(h(`<div class="secret">الإجابة: <b>${esc(secret.a)}</b></div>`));
    const r = h(`<div class="row center"></div>`);
    const btn = (label, cls, type, data) => { const b = h(`<button class="btn ${cls}">${label}</button>`); b.onclick = () => act(type, data); r.appendChild(b); };
    if (['idle', 'result'].includes(B.phase)) btn('جولة جديدة ▶', 'primary big', 'round');
    if (live) btn('إنهاء الاستقبال', '', 'endb');
    if (B.phase === 'answer') { btn('صحيح ✔', 'ok', 'judge', { ok: true }); btn('خطأ ✘', 'bad', 'judge', { ok: false }); btn('إظهار الإجابة', 'ghost', 'reveal'); }
    if (B.phase === 'result' && B.withQ && !B.reveal) btn('إظهار الإجابة', 'ghost', 'reveal');
    if (!['idle', 'result'].includes(B.phase)) btn('إعادة الجولة', 'ghost', 'round');
    btn('إنهاء اللعبة', 'ghost', 'stop');
    bar.appendChild(r);
    if (leaderOn() && B.phase === 'answer' && B.sugg) bar.appendChild(h(`<p class="note" style="text-align:center">اقتراح التحكيم الآلي: ${B.sugg === 'ok' ? 'صحيحة' : B.sugg === 'near' ? 'قريبة' : 'غير مطابقة'}</p>`));
    w.appendChild(bar);
  }
  return w;
}
const nameOf_ = uid => (players[uid] || {}).name || '?';

function updateTimers() {
  goneCheck();
  $$('[data-deadline]').forEach(el => { const d = +el.dataset.deadline; if (!d) { el.textContent = ''; return; } const s = Math.max(0, Math.ceil((d - net.now()) / 1000)); el.textContent = s ? s + ' ث' : ''; el.classList.toggle('low', s <= 5); });
}

/* ============ المحرك (يعمل في جهاز منشئ الغرفة فقط) ============ */
const Engine = (() => {
  let started = false, timer = null, buzzWait = null, S = null;
  const commit = () => { S.v = (S.v || 0) + 1; state = S; return net.set(code + '/state', S); };
  const sideOf = uid => arr(S.L.sides).indexOf(partOf(uid));

  let offs = [], ready = false, queue = [];
  function start() {
    if (started) return; started = true; ready = false; queue = [];
    offs = [
      // الرسائل التي تصل قبل اكتمال استعادة الحالة (بعد تحديث الصفحة) تنتظر ولا تضيع
      net.on(code + '/state', v => { if (S) return; if (v) { S = v; delete S.hostOff; resume().finally(flush); } else flush(); }),
      net.onAdded(code + '/inbox', (k, m) => { net.remove(code + '/inbox/' + k); if (!(m && m.by)) return; if (ready) handle(m); else queue.push(m); }),
      net.on(code + '/buzz', v => { if (S && S.view === 'buzz') bOnBuzz(v || {}); else onBuzz(v || {}); }),
    ];
  }
  /** عند مغادرة الغرفة: فصل المستمعين وتصفير الحالة حتى تعمل الغرفة التالية من البداية */
  function stop() {
    offs.forEach(f => typeof f === 'function' && f()); offs = []; started = false; ready = false; queue = []; S = null; cur = null;
    clearTimeout(timer); clearTimeout(buzzWait); buzzWait = null; clearTimeout(bt); clearTimeout(bEnd); bEnd = null; X.clearTimers(); X.sec = {};
  }
  /* سياق الألعاب العامة (online-games.js) */
  const T = {};
  const X = {
    get S() { return S; }, sec: {},
    commit: () => commit(), now: () => net.now(),
    saveSec: () => net.set(code + '/secret', X.sec),
    priv: (uid, v) => net.set(`${code}/priv/${uid}`, v), clearPriv: () => net.remove(code + '/priv'),
    // الأطراف التي فيها لاعبون فعلًا: فريق فارغ لا يأخذ دورًا ولا يُنتظر جوابه
    parts: () => { const all = parts().map(p => p.id), used = new Set(Object.keys(players).map(partOf).filter(Boolean)); const live = all.filter(id => used.has(id)); return live.length ? live : all; }, partOf, players: () => players, nameOf: u => (players[u] || {}).name || '?',
    members: part => Object.entries(players).filter(([u]) => partOf(u) === part).sort((a, b) => (a[1].at || 0) - (b[1].at || 0)).map(([u]) => u),
    eligible: () => Object.entries(players).filter(([u, p]) => partOf(u) && p.on !== false).map(([u]) => u),
    award(p, n) { if (!p) return; S.scores = S.scores || {}; S.scores[p] = (S.scores[p] || 0) + n; if (S.G) { S.G.gain = S.G.gain || {}; S.G.gain[p] = (S.G.gain[p] || 0) + n; } },
    timer(name, ms, fn) { clearTimeout(T[name]); T[name] = setTimeout(fn, Math.max(0, ms)); },
    clearTimers() { Object.keys(T).forEach(k => { clearTimeout(T[k]); delete T[k]; }); },
    deadline(ms) { S.G.deadline = net.now() + ms; const id = S.G.id, q = S.G.qid; X.timer('dl', ms + 250, () => { if (S.G && S.G.id === id && S.G.qid === q) GAMES[id].onDeadline?.(X); }); },
    leaderOn,
  };

  function flush() { ready = true; queue.splice(0).forEach(m => { try { handle(m); } catch (e) { console.warn('msg', e); } }); }
  async function resume() {
    if (S.G) {
      X.sec = (await net.get(code + '/secret')) || {};
      // القوائم الفارغة لا تُحفظ في القاعدة؛ نعيدها حتى لا تضيع الإجابات التالية
      for (const k of ['picks', 'subs', 'votes']) if (!X.sec[k] || typeof X.sec[k] !== 'object') X.sec[k] = {};
      if (!Object.keys(players).length) players = (await net.get(code + '/players')) || {};
      const G = S.G, g = GAMES[G.id];
      if (G.deadline && G.phase !== 'end') X.deadline(Math.max(0, G.deadline - net.now()));
      g && g.resume && g.resume(X);
      return;
    }
    if (!S.L && !S.B) return;
    const s = await net.get(code + '/secret'); if (s) cur = { a: s.a, al: arr(s.al) };
    if (S.B) return bSchedule();
    if (S.L.phase === 'buzz' && !S.L.openAt) S.L.openAt = net.now(); schedule();
  }
  /* القائد (لاعب جُعل قائدًا) انقطع: إن لم يرجع خلال المهلة تنتهي اللعبة الجارية للجميع */
  let lt = null;
  const leaderGone = () => { const L = meta && meta.leader && meta.leader !== meta.owner && players[meta.leader]; return !!(L && L.on === false && S && S.view !== 'lobby'); };
  function onPlayers() {
    if (!leaderGone()) { clearTimeout(lt); lt = null; return; }
    if (!lt) lt = setTimeout(() => { lt = null; if (leaderGone()) { cmd(me(), 'stop'); toast('خرج القائد فانتهت اللعبة', 4000); } }, GRACE);
  }

  function handle(m) {
    if (!S) return;
    const leader = meta.leader && m.by === meta.leader;
    if (m.type === 'cmd' && leader) return cmd(m.by, m.cmd, m);
    if (m.type === 'cmd') return;
    if (S.view === 'game' && S.G) return GAMES[S.G.id].msg(X, m);
    if (m.type === 'pick') return pick(m.by, m.k, false);
    if (m.type === 'answer') return S.view === 'buzz' ? bAnswer(m.by, m.text, m.qid) : answer(m.by, m.text, m.qid);
  }
  function cmd(by, type, d = {}) {
    if (!S) return;
    const L = S.L;
    if (type === 'startGame' && GAMES[d.id]) { delete S.L; delete S.B; net.remove(code + '/buzz'); GAMES[d.id].start(X, d.cfg || {}); return; }
    if (S.view === 'game' && S.G && !['adjust', 'stop'].includes(type)) {
      if (type === 'again') return GAMES[S.G.id].start(X, S.G.cfg);
      return GAMES[S.G.id].cmd(X, type, d);
    }
    if (S.view === 'buzz' && S.B) switch (type) { // أوامر تحدي الأزرار
      case 'round': return bRound();
      case 'endb': return bFinish();
      case 'judge': return bJudge(!!d.ok);
      case 'reveal': S.B.reveal = cur ? cur.a : ''; return commit();
    }
    switch (type) {
      case 'adjust': S.scores = S.scores || {}; S.scores[d.p] = (S.scores[d.p] || 0) + (d.d > 0 ? 1 : -1); return commit();
      case 'startLetters': delete S.B; delete S.G; X.clearTimers(); return startLetters(d);
      case 'startBuzz': return startBuzz(d);
      case 'pick': return pick(by, d.k, true);
      case 'judge': if (L && ['answer', 'steal'].includes(L.phase)) judge(!!d.ok); return;
      case 'give': if (L && ['read', 'buzz', 'answer', 'steal'].includes(L.phase) && (d.side === 0 || d.side === 1)) { if (L.last && L.last.ok === 'wait') L.last.ok = L.ans && L.ans.side === d.side; toReveal(d.side); } return;
      case 'skip': if (L && ['read', 'buzz', 'answer', 'steal'].includes(L.phase)) newQuestion(L.cell); return;
      case 'reveal': if (L && ['read', 'buzz', 'answer', 'steal'].includes(L.phase)) toReveal(-1); return;
      case 'next': if (L && L.phase === 'won') nextMatch(); return;
      case 'stop': clearTimeout(timer); clearTimeout(bt); clearTimeout(bEnd); bEnd = null; X.clearTimers(); S.view = 'lobby'; delete S.L; delete S.B; delete S.G; net.remove(code + '/secret'); net.remove(code + '/buzz'); net.remove(code + '/priv'); return commit();
    }
  }

  /* ---- الدوري ---- */
  function roundRobin(ids) { // طريقة الدائرة: كل طرف يلعب مرة في كل جولة قدر الإمكان
    const a = ids.slice(); if (a.length % 2) a.push(null);
    const n = a.length, out = [];
    for (let r = 0; r < n - 1; r++) { for (let i = 0; i < n / 2; i++) { const x = a[i], y = a[n - 1 - i]; if (x && y) out.push({ a: x, b: y, w: '' }); } a.splice(1, 0, a.pop()); }
    return out;
  }
  function startLetters(cfg) {
    const ids = shuffle(X.parts()); // الفرق الفارغة لا تدخل الدوري
    S.view = 'letters';
    S.L = { N: cfg.N || 5, secs: cfg.secs || 15, league: roundRobin(ids), cur: 0, used: [] };
    newBoard();
  }
  function newBoard() {
    const L = S.L, N = L.N, m = arr(L.league)[L.cur];
    const keys = shuffle(Object.keys(window.BANK.letters).filter(k => window.BANK.letters[k].length));
    Object.assign(L, { letters: keys.slice(0, N * N), own: Array(N * N).fill(-1), sides: [m.a, m.b], picker: rand(2), phase: 'pick', win: [], cell: -1, q: '', deadline: 0, buzzes: [], last: null, reveal: '', locked: {}, pressed: {}, gain: -1 });
    net.remove(code + '/buzz'); commit();
  }
  function nextMatch() {
    const L = S.L; L.cur++;
    if (L.cur >= arr(L.league).length) { L.phase = 'done'; clearTimeout(timer); return commit(); }
    newBoard();
  }

  /* ---- السؤال ---- */
  function pick(by, k, trusted) {
    const L = S.L; if (!L || L.phase !== 'pick') return;
    if (!trusted && sideOf(by) !== L.picker) return;
    if (!(k >= 0 && k < L.N * L.N) || arr(L.own)[k] !== -1) return;
    newQuestion(k);
  }
  function newQuestion(k) {
    const L = S.L, letter = arr(L.letters)[k], pool = window.BANK.letters[letter];
    const used = new Set(arr(L.used));
    let rest = pool.filter(x => !used.has(x.q)); if (!rest.length) rest = pool;
    const x = pick_(rest); used.add(x.q); L.used = [...used].slice(-400);
    Object.assign(L, { cell: k, letter, q: x.q, qid: Math.random().toString(36).slice(2, 9), phase: 'read', deadline: 0, ans: null, buzzes: [], last: null, reveal: '', locked: {}, pressed: {}, gain: -1, sugg: '' });
    net.set(code + '/secret', { a: x.a, al: x.al || [] });
    cur = { a: x.a, al: x.al || [] };
    net.remove(code + '/buzz');
    commit(); schedule();
  }
  let cur = null;
  const pick_ = a => a[rand(a.length)];

  function schedule() {
    clearTimeout(timer); const L = S.L; if (!L) return;
    if (L.phase === 'read') timer = setTimeout(() => { if (S.L.phase !== 'read') return; L.phase = 'buzz'; L.openAt = net.now(); L.deadline = net.now() + 20000; commit(); schedule(); }, 1800);
    else if (['buzz', 'answer', 'steal'].includes(L.phase)) timer = setTimeout(() => timeout(), Math.max(0, L.deadline - net.now()) + 300);
    else if (L.phase === 'reveal') timer = setTimeout(() => { if (S.L.phase === 'reveal') { S.L.phase = 'pick'; S.L.q = ''; commit(); } }, 3500);
  }
  function timeout() {
    const L = S.L;
    if (L.phase === 'buzz') return toReveal(-1);
    if (L.phase === 'answer' || L.phase === 'steal') { L.last = { name: L.phase === 'answer' ? (players[L.ans.uid] || {}).name : '', text: 'انتهى الوقت', ok: false }; return judge(false); }
  }

  /* ---- الضغط: الترتيب بوقت الخادم، مع نافذة انتظار قصيرة لوصول الضغطات المتزامنة ---- */
  function onBuzz(all) {
    const L = S && S.L; if (!L || !['read', 'buzz'].includes(L.phase)) return;
    let changed = false;
    for (const [uid, b] of Object.entries(all)) {
      if (!b || b.q !== L.qid || sideOf(uid) < 0 || (L.locked || {})[uid] || (L.pressed || {})[uid]) continue;
      if (L.phase === 'read' || b.t < L.openAt) { L.locked = L.locked || {}; L.locked[uid] = true; changed = true; continue; }
      L.pressed = L.pressed || {}; L.pressed[uid] = b.t; changed = true;
    }
    if (changed) commit();
    if (L.phase === 'buzz' && Object.keys(L.pressed || {}).length && !buzzWait) buzzWait = setTimeout(() => { buzzWait = null; decideBuzz(); }, 400);
  }
  function decideBuzz() {
    const L = S.L; if (L.phase !== 'buzz') return;
    const order = Object.entries(L.pressed || {}).sort((a, b) => a[1] - b[1]);
    if (!order.length) return;
    const [uid, t0] = order[0];
    L.buzzes = order.map(([u, t]) => ({ name: (players[u] || {}).name || '?', ms: t - t0 }));
    L.ans = { uid, side: sideOf(uid) }; L.phase = 'answer'; L.deadline = net.now() + L.secs * 1000;
    Sound.tone(880, .15, 'square', .14);
    commit(); schedule();
  }

  /* ---- الإجابة والتحكيم ---- */
  function answer(by, text, qid) {
    const L = S.L; if (!L || qid !== L.qid) return;
    const ok = (L.phase === 'answer' && by === L.ans.uid) || (L.phase === 'steal' && sideOf(by) === L.ans.side);
    if (!ok) return;
    const r = Ar.match(text, cur ? cur.a : '', cur ? cur.al : []);
    L.last = { name: (players[by] || {}).name || '', text: String(text).slice(0, 60), ok: r.ok };
    L.sugg = r.level === 'exact' ? 'ok' : r.level;
    if (leaderOn()) { L.last.ok = 'wait'; return commit(); } // القائد يقرر
    judge(r.ok);
  }
  function judge(ok) {
    const L = S.L, side = L.ans ? L.ans.side : -1;
    if (L.last) L.last.ok = ok;
    if (ok && side >= 0) { Sound.ok(); return toReveal(side); }
    Sound.bad();
    if (L.phase === 'answer') { L.phase = 'steal'; L.ans = { side: 1 - side }; L.deadline = net.now() + L.secs * 1000; commit(); return schedule(); }
    toReveal(-1);
  }
  function toReveal(side) {
    const L = S.L; clearTimeout(timer);
    L.reveal = cur ? cur.a : ''; L.gain = side; L.deadline = 0;
    if (side >= 0) {
      const own = arr(L.own); own[L.cell] = side; L.own = own; L.picker = side;
      const path = Hex.winPath(own, side, L.N);
      if (path) {
        L.win = path; L.wside = side; L.phase = 'won';
        const wid = arr(L.sides)[side], lg = arr(L.league); lg[L.cur].w = wid; L.league = lg;
        S.scores = S.scores || {}; S.scores[wid] = (S.scores[wid] || 0) + 1;
        Sound.win(); confetti();
        return commit();
      }
    }
    L.phase = 'reveal'; commit(); schedule();
  }

  /* ======== تحدي الأزرار ========
     كل جوال يُشعل ضوءه الأخضر عند goAt (بوقت الخادم المزامَن) ويقيس زمن الاستجابة محليًا من لحظة ظهور الضوء
     حتى لحظة اللمس (event.timeStamp)، فلا يؤثر بطء الإنترنت في الترتيب. */
  let bt = null, bEnd = null;
  const nameOf = uid => (players[uid] || {}).name || '?';
  const BPOOL = () => [...window.CURATED.map(x => ({ q: x.q, a: x.o[0] })), ...window.BANK.quiz, ...window.BANK.islamic];
  const eligible = () => Object.entries(players).filter(([u, p]) => partOf(u) && p.on !== false).map(([u]) => u);
  const bAward = p => { S.scores = S.scores || {}; S.scores[p] = (S.scores[p] || 0) + (S.B.pts || 1); };

  function startBuzz(cfg) {
    clearTimeout(timer); X.clearTimers(); S.view = 'buzz'; delete S.L; delete S.G;
    S.B = { withQ: !!cfg.withQ, secs: cfg.secs || 15, pts: 1, n: 0, phase: 'idle', used: [] };
    net.remove(code + '/secret'); net.remove(code + '/buzz'); commit();
  }
  function bRound() {
    const B = S.B; clearTimeout(bt); clearTimeout(bEnd); bEnd = null;
    Object.assign(B, { n: (B.n || 0) + 1, rid: 'r' + Math.random().toString(36).slice(2, 9), goAt: net.now() + 2500 + rand(2500), phase: 'wait', res: {}, queue: [], qi: 0, last: null, reveal: '', msg: '', deadline: 0, win: '', sugg: '' });
    if (B.withQ) {
      const pool = BPOOL(), used = new Set(arr(B.used));
      let idx = [...pool.keys()].filter(i => !used.has(i)); if (!idx.length) { used.clear(); idx = [...pool.keys()]; }
      const i = pick_(idx); used.add(i); B.used = [...used].slice(-800);
      B.q = pool[i].q; cur = { a: pool[i].a, al: arr(pool[i].al) }; net.set(code + '/secret', cur);
    } else { B.q = ''; cur = null; }
    net.remove(code + '/buzz'); commit(); bSchedule();
  }
  function bSchedule() {
    clearTimeout(bt); const B = S.B; if (!B) return;
    if (B.phase === 'wait') bt = setTimeout(() => { if (S.B === B && B.phase === 'wait') { B.phase = 'go'; commit(); bSchedule(); } }, Math.max(0, B.goAt - net.now()));
    else if (B.phase === 'go') bt = setTimeout(bFinish, Math.max(0, B.goAt + 10000 - net.now()));
    else if (B.phase === 'answer') bt = setTimeout(() => { if (S.B === B && B.phase === 'answer') { B.last = { name: nameOf(arr(B.queue)[B.qi].uid), text: 'انتهى الوقت', ok: false }; bJudge(false); } }, Math.max(0, B.deadline - net.now()) + 300);
  }
  function bOnBuzz(all) {
    const B = S.B; if (!B || !['wait', 'go'].includes(B.phase)) return;
    let ch = false; B.res = B.res || {};
    for (const [uid, b] of Object.entries(all)) {
      if (!b || b.q !== B.rid || !partOf(uid) || B.res[uid]) continue;
      const foul = !(typeof b.rt === 'number' && b.rt >= 0) || b.t < B.goAt - 500; // الثانية: حماية من جوال ساعته خاطئة
      B.res[uid] = foul ? { foul: true } : { rt: Math.round(b.rt * 10) / 10 }; ch = true;
    }
    if (!ch) return;
    commit();
    if (eligible().every(u => B.res[u])) { clearTimeout(bEnd); bEnd = setTimeout(bFinish, 300); }
    else if (!bEnd && Object.values(B.res).some(r => !r.foul)) bEnd = setTimeout(bFinish, 3000); // مهلة للبقية بعد أول ضغطة
  }
  function bFinish() {
    clearTimeout(bt); clearTimeout(bEnd); bEnd = null;
    const B = S.B; if (!B || !['wait', 'go'].includes(B.phase)) return;
    const ok = Object.entries(B.res || {}).filter(([, r]) => !r.foul).sort((a, b) => a[1].rt - b[1].rt);
    const seen = new Set(), q = [];
    for (const [uid, r] of ok) { const p = partOf(uid); if (!p || seen.has(p)) continue; seen.add(p); q.push({ uid, part: p, rt: r.rt }); } // أسرع لاعب يمثّل فريقه
    B.queue = q; B.qi = 0;
    if (!q.length) { B.phase = 'result'; B.msg = Object.keys(B.res || {}).length ? 'الجميع ضغط مبكرًا!' : 'لم يضغط أحد'; B.reveal = cur ? cur.a : ''; return commit(); }
    if (!B.withQ) { bAward(q[0].part); B.win = q[0].part; B.phase = 'result'; Sound.ok(); return commit(); }
    B.phase = 'answer'; B.deadline = net.now() + B.secs * 1000; Sound.tone(880, .15, 'square', .14); commit(); bSchedule();
  }
  function bAnswer(by, text, qid) {
    const B = S.B; if (!B || B.phase !== 'answer' || qid !== B.rid) return;
    const c = arr(B.queue)[B.qi]; if (!c || c.uid !== by) return;
    const r = Ar.match(text, cur ? cur.a : '', cur ? cur.al : []);
    B.last = { name: nameOf(by), text: String(text).slice(0, 60), ok: r.ok }; B.sugg = r.level === 'exact' ? 'ok' : r.level;
    if (leaderOn()) { B.last.ok = 'wait'; return commit(); } // القائد يقرر
    bJudge(r.ok);
  }
  function bJudge(ok) {
    const B = S.B; if (!B || B.phase !== 'answer') return; clearTimeout(bt);
    const c = arr(B.queue)[B.qi];
    if (!B.last || B.last.ok === 'wait' || B.last.name !== nameOf(c.uid)) B.last = { name: nameOf(c.uid), text: B.last && B.last.ok === 'wait' ? B.last.text : '', ok };
    else B.last.ok = ok;
    if (ok) { bAward(c.part); B.win = c.part; B.phase = 'result'; B.reveal = cur ? cur.a : ''; Sound.ok(); return commit(); }
    Sound.bad(); B.qi++;
    if (B.qi < arr(B.queue).length) { B.deadline = net.now() + B.secs * 1000; commit(); return bSchedule(); }
    B.phase = 'result'; B.msg = 'لم يُجب أحد إجابة صحيحة'; B.reveal = cur ? cur.a : ''; commit();
  }

  return { start, stop, cmd, onPlayers };
})();

boot();
