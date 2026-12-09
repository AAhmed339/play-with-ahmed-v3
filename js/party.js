/* لمّة أحمد — مجموعة ألعاب جماعية على شاشة واحدة */
'use strict';

const DIFF = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };
const DPTS = { easy: 1, medium: 2, hard: 3 };

/* ---------- بناء أسئلة الاختيار من متعدد بخيارات خاطئة معقولة ---------- */
const MC = (() => {
  const isNum = s => /^-?\d+(\.\d+)?$/.test(String(s).trim());
  const numDistractors = a => {
    const n = parseFloat(a), dec = (String(a).split('.')[1] || '').length;
    const span = Math.max(3, Math.round(Math.abs(n) * .25));
    const set = new Set();
    for (let tries = 0; set.size < 3 && tries < 200; tries++) {
      let v = n + (rand(2) ? 1 : -1) * (1 + rand(span));
      if (n > 0 && v <= 0) continue;
      v = Number(v.toFixed(dec)); if (v !== n) set.add(String(v));
    }
    return [...set];
  };
  const build = items => {
    const byCat = {};
    items.forEach(x => (byCat[x.c] = byCat[x.c] || []).push(x));
    const out = [];
    for (const x of items) {
      let wrong;
      if (isNum(x.a)) wrong = numDistractors(x.a);
      else {
        const stem = x.q.split(' ').slice(0, 2).join(' ');
        const same = byCat[x.c].filter(y => y !== x && !isNum(y.a) && Ar.core(y.a) !== Ar.core(x.a) && !(x.al || []).some(z => Ar.core(z) === Ar.core(y.a)));
        const close = same.filter(y => y.q.startsWith(stem));
        // نقبل الخيارات الخاطئة فقط إن كانت من نفس نوع السؤال (مثلًا عواصم مع عواصم)
        wrong = [...new Set(shuffle(close).map(y => y.a))].slice(0, 3);
      }
      if (wrong.length === 3) out.push({ q: x.q, a: x.a, o: [x.a, ...wrong], d: x.d, c: x.c });
    }
    return out;
  };
  let cache;
  return {
    all() {
      if (!cache) cache = [...window.CURATED.map(x => ({ ...x, a: x.o[0] })), ...build(window.BANK.quiz)];
      return cache;
    },
  };
})();

/* ---------- إعدادات عامة لكل لعبة ---------- */
function settingsCard(body, game, fields, onStart) {
  const key = 'cfg:' + game.id;
  const cfg = Object.assign({}, ...fields.map(f => ({ [f.k]: f.def })), Store.get(key, {}));
  const card = h(`<div class="card stage"><p class="lead">${esc(U(game.rules))}</p><div class="row" data-f></div>
    <div class="row"><button class="btn primary big" data-start>ابدأ</button><span class="note" data-left></span></div></div>`);
  fields.forEach(f => {
    const w = h(`<div class="field"><label>${f.label}</label><div class="seg">${f.opts.map(([v, l]) => `<button data-v="${v}" class="${String(cfg[f.k]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div></div>`);
    $('.seg', w).onclick = e => { const b = e.target.closest('button'); if (!b) return; cfg[f.k] = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v; $$('button', w).forEach(x => x.classList.toggle('on', x === b)); Store.set(key, cfg); upd(); };
    $('[data-f]', card).appendChild(w);
  });
  const upd = () => { if (game.count) $('[data-left]', card).textContent = `متاح دون تكرار: ${game.count(cfg)}`; };
  upd();
  $('[data-start]', card).onclick = () => { Store.set(key, cfg); onStart(cfg); };
  body.innerHTML = ''; body.appendChild(card);
}
const ROUNDS = { k: 'rounds', label: 'عدد الأسئلة', def: 10, opts: [[5, '5'], [10, '10'], [15, '15'], [20, '20']] };
/* في الألعاب بالدور: عدد الأسئلة لكل مشارك، فيحصل الجميع على فرص متساوية */
const TURNS = (def = 2) => ({ k: 'turns', label: U('أسئلة لكل فريق'), def, opts: [[1, '1'], [2, '2'], [3, '3'], [5, '5']] });
const SECS = { k: 'secs', label: 'المهلة', def: 30, opts: [[15, '15 ث'], [30, '30 ث'], [45, '45 ث'], [60, '60 ث']] };
const DIFFF = { k: 'diff', label: 'المستوى', def: 'all', opts: [['all', 'الكل'], ['easy', 'سهل'], ['medium', 'متوسط'], ['hard', 'صعب']] };

/** حلقة أسئلة متتابعة مع تدوير الدور وحساب نقاط اللعبة */
function loop(body, meta, rounds, renderOne, again, { turnBased = true } = {}) {
  const gained = App.teams.map(() => 0); let n = 0;
  const award = (i, p) => { App.award(i, p); gained[i] += p; };
  const next = () => {
    if (n >= rounds) { App.setTurn(-1); meta.innerHTML = ''; return endScreen(body, gained, again); }
    const turn = n % App.teams.length; n++;
    const member = turnBased ? App.nextMember(turn) : '';
    meta.innerHTML = `${turnBased ? `<span class="pill">الدور: ${teamName(turn)}${member ? ` — يجيب <b>${esc(member)}</b>` : ''}</span>` : ''}<span class="pill">السؤال <b class="num">${n}</b> من <b class="num">${rounds}</b></span>`;
    App.setTurn(turnBased ? turn : -1); body.innerHTML = '';
    renderOne({ turn, award, next, n, member });
  };
  next();
}
const nextBtn = (fn, label = 'التالي ←') => { const b = h(`<div class="row center"><button class="btn primary big">${label}</button></div>`); $('button', b).onclick = fn; return b; };
const teamName = i => `<b style="color:${App.teams[i].color}">${esc(App.teams[i].name)}</b>`;

/* ---------- لعبة اختيار من متعدد ---------- */
function runMC(body, meta, game, cfg, pool, again) {
  loop(body, meta, cfg.turns * App.teams.length, ({ turn, award, next }) => {
    const x = App.draw(game.id, pool);
    const opts = x.o.length === 2 ? x.o.slice() : shuffle(x.o);
    const pts = cfg.scoring === 'diff' ? (DPTS[x.d] || 1) : 1;
    let cur = turn; const tried = new Set([turn]); let over = false;
    const st = h(`<div class="stage">
      <div class="row"><span class="pill" data-who></span><span class="pill">${esc(x.c || '')} · ${DIFF[x.d] || ''} · <b class="num">${pts}</b> ${pts === 1 ? 'نقطة' : 'نقاط'}</span><span class="spacer"></span><div data-t></div></div>
      <div class="card qbox">${esc(x.q)}</div>
      <div class="options">${opts.map((o, k) => `<button class="opt" data-o="${esc(o)}"><span class="k num">${k + 1}</span>${esc(o)}</button>`).join('')}</div>
      <div class="verdict"></div><div data-n></div>
      <p class="kbdhint">اختيار بالأرقام <kbd>1</kbd>–<kbd>${opts.length}</kbd></p></div>`);
    body.appendChild(st);
    const who = () => { $('[data-who]', st).innerHTML = `يجيب: ${teamName(cur)}${cur !== turn ? ' (سرقة بنقطة واحدة)' : ''}`; App.setTurn(cur); };
    who();
    let timer = countdown($('[data-t]', st), cfg.secs, { onEnd: () => wrong(null) });
    const finish = () => {
      over = true; timer.stop(); App.setTurn(-1);
      $$('.opt', st).forEach(b => { b.disabled = true; if (b.dataset.o === x.a) b.classList.add('right'); });
      $('[data-n]', st).appendChild(nextBtn(next));
    };
    const wrong = btn => {
      if (over) return;
      if (btn) { btn.classList.add('wrong'); btn.disabled = true; }
      Sound.bad();
      const left = $$('.opt:not([disabled])', st).length;
      const nxt = App.teams.map((_, k) => (cur + 1 + k) % App.teams.length).find(k => !tried.has(k));
      if (nxt === undefined || left <= 1 || x.o.length === 2) { $('.verdict', st).className = 'verdict bad'; $('.verdict', st).textContent = 'الإجابة الصحيحة: ' + x.a; return finish(); }
      cur = nxt; tried.add(cur); who();
      $('.verdict', st).className = 'verdict near'; $('.verdict', st).textContent = U('خطأ — فرصة سرقة للفريق التالي');
      timer.stop(); timer = countdown($('[data-t]', st), Math.max(10, Math.round(cfg.secs / 2)), { onEnd: () => wrong(null) });
    };
    const choose = btn => {
      if (over || btn.disabled) return;
      if (btn.dataset.o === x.a) { Sound.ok(); award(cur, cur === turn ? pts : 1); $('.verdict', st).className = 'verdict ok'; $('.verdict', st).innerHTML = `✔ صحيح — ${teamName(cur)}`; finish(); }
      else wrong(btn);
    };
    $$('.opt', st).forEach(b => b.onclick = () => choose(b));
    const kd = e => { const k = +e.key; if (k >= 1 && k <= opts.length && e.target.tagName !== 'INPUT') choose($$('.opt', st)[k - 1]); else if (e.key === 'Enter' && over) next(); };
    document.addEventListener('keydown', kd);
    const prevNext = next; next = () => { document.removeEventListener('keydown', kd); prevNext(); };
    App.onLeave(() => document.removeEventListener('keydown', kd));
  }, again);
}

/* ---------- لعبة إجابة مفتوحة (رابط، مثل…) ---------- */
function runOpen(body, meta, game, cfg, pool, again, { prefix = '', hint } = {}) {
  loop(body, meta, cfg.turns * App.teams.length, ({ turn, award, next }) => {
    const x = App.draw(game.id, pool);
    let cur = turn; const tried = new Set([turn]); let over = false;
    const st = h(`<div class="stage">
      <div class="row"><span class="pill" data-who></span><span class="spacer"></span><div data-t></div></div>
      <div class="card qbox"><span class="meta">${prefix}</span>${esc(x.q)}</div>
      <div data-hint></div><div class="answer hidden">${esc(x.a)}</div><div data-j></div>
      <div class="judge" data-m><button class="btn ok" data-ok>صحيح (حكم يدوي)</button><button class="btn bad" data-no>خطأ</button>${hint ? '<button class="btn" data-h>تلميح (−نقطة)</button>' : ''}<button class="btn ghost" data-show>إظهار الإجابة</button></div>
      <div data-n></div></div>`);
    body.appendChild(st);
    let pts = 2, timer;
    const who = () => { $('[data-who]', st).innerHTML = `يجيب: ${teamName(cur)} · <b class="num">${cur === turn ? pts : 1}</b> نقطة`; App.setTurn(cur); };
    const start = s => { timer && timer.stop(); timer = countdown($('[data-t]', st), s, { onEnd: () => miss() }); };
    const reveal = () => { over = true; timer.stop(); App.setTurn(-1); $('.answer', st).classList.remove('hidden'); $('[data-m]', st).classList.add('hidden'); $('[data-j]', st).classList.add('hidden'); $('[data-n]', st).appendChild(nextBtn(next)); };
    const hit = () => { if (over) return; Sound.ok(); award(cur, cur === turn ? pts : 1); reveal(); };
    const miss = () => {
      if (over) return; Sound.bad();
      const nxt = App.teams.map((_, k) => (cur + 1 + k) % App.teams.length).find(k => !tried.has(k));
      if (nxt === undefined) return reveal();
      cur = nxt; tried.add(cur); who(); start(Math.max(10, Math.round(cfg.secs / 2)));
    };
    who(); start(cfg.secs);
    $('[data-j]', st).appendChild(judgeBox(() => ({ a: x.a, al: x.al }), r => { if (r.ok) hit(); else miss(); }));
    $('[data-ok]', st).onclick = hit; $('[data-no]', st).onclick = miss; $('[data-show]', st).onclick = reveal;
    const hb = $('[data-h]', st); if (hb) hb.onclick = () => { $('[data-hint]', st).innerHTML = `<p class="kbdhint" style="font-size:18px">${esc(hint(x))}</p>`; pts = 1; who(); hb.disabled = true; };
    $('input', st).focus();
  }, again);
}

/* ---------- تلميحات متدرجة (مين أنا / مسيرة لاعب) ---------- */
function runClues(body, meta, game, cfg, pool, again) {
  loop(body, meta, cfg.rounds, ({ award, next }) => {
    App.setTurn(-1);
    const x = App.draw(game.id, pool, y => y.a);
    let shown = 1, over = false;
    const st = h(`<div class="stage">
      <div class="row"><span class="pill">قيمة الإجابة الآن: <b class="num" data-v></b> نقاط</span><span class="spacer"></span><span class="pill">${U('أي فريق يجيب أولًا')}</span></div>
      <div class="card qbox" style="padding:14px">${esc(x.q || 'من اللاعب؟ محطات مسيرته بالترتيب')}</div>
      <div class="clues">${x.clues.map((c, k) => `<div class="clue ${k ? 'locked' : ''}">${k + 1}. ${esc(c)}</div>`).join('')}</div>
      <div class="answer hidden">${esc(x.a)}</div><div data-j></div><div data-aw></div>
      <div class="row center" data-m><button class="btn primary" data-more>اكشف التلميح التالي</button><button class="btn ghost" data-show>إظهار الإجابة</button></div><div data-n></div></div>`);
    body.appendChild(st);
    const val = () => x.clues.length - shown + 1;
    const upd = () => { $('[data-v]', st).textContent = val(); $$('.clue', st).forEach((c, k) => c.classList.toggle('locked', k >= shown)); $('[data-more]', st).disabled = shown >= x.clues.length; };
    const reveal = () => { over = true; shown = x.clues.length; upd(); $('.answer', st).classList.remove('hidden'); ['[data-m]', '[data-j]', '[data-aw]'].forEach(s => $(s, st).classList.add('hidden')); $('[data-n]', st).appendChild(nextBtn(next)); };
    upd();
    let judged = false;
    $('[data-j]', st).appendChild(judgeBox(() => ({ a: x.a, al: x.al }), r => { judged = r.ok; if (r.ok) toast(U('اختر الفريق الذي أجاب')); }));
    $('[data-aw]', st).appendChild(teamButtons('أجاب صحيحًا:', i => { if (over) return; award(i, val()); Sound.ok(); reveal(); }));
    $('[data-more]', st).onclick = () => { if (shown < x.clues.length) { shown++; Sound.tick(); upd(); } };
    $('[data-show]', st).onclick = reveal;
  }, again, { turnBased: false });
}

/* ---------- قدّرها ---------- */
function runEstimate(body, meta, game, cfg, again) {
  const pool = window.BANK.estimate;
  loop(body, meta, cfg.rounds, ({ award, next }) => {
    App.setTurn(-1);
    const x = App.draw(game.id, pool);
    const st = h(`<div class="stage"><div class="card qbox">${esc(x.q)}</div>
      <div class="teamrow">${App.teams.map((t, i) => `<div class="teaminput" style="--c:${t.color}"><label>${esc(t.name)}</label><input inputmode="decimal" data-i="${i}"></div>`).join('')}</div>
      <div data-r></div><div class="row center" data-m><button class="btn primary big" data-rev>اكشف</button></div></div>`);
    body.appendChild(st); $('input', st).focus();
    $('[data-rev]', st).onclick = () => {
      const a = Number(x.a);
      const res = $$('input', st).map(inp => { const v = parseFloat(Ar.norm(inp.value).replace(/,/g, '')); return { i: +inp.dataset.i, v, err: Number.isFinite(v) ? Math.abs(v - a) : Infinity }; });
      const best = Math.min(...res.map(r => r.err));
      res.forEach(r => { if (Number.isFinite(r.err) && r.err === best) award(r.i, 1); if (r.err === 0) award(r.i, 1); });
      $('[data-m]', st).classList.add('hidden');
      $('[data-r]', st).appendChild(h(`<div class="card"><div class="answer">الإجابة: <span class="num">${fmtNum(a)}</span></div>
        <table class="res"><tr><th>${U('الفريق')}</th><th>التقدير</th><th>الفارق</th><th>نسبة الخطأ</th></tr>${res.slice().sort((p, q) => p.err - q.err).map(r => `<tr><td>${teamName(r.i)}</td><td class="num">${Number.isFinite(r.v) ? fmtNum(r.v) : '—'}</td><td class="num">${Number.isFinite(r.err) ? fmtNum(r.err) : '—'}</td><td class="num">${Number.isFinite(r.err) && a ? (r.err / Math.abs(a) * 100).toFixed(1) + '%' : '—'}</td></tr>`).join('')}</table>
        <p class="note">الأقرب يأخذ نقطة، والإصابة التامة نقطة إضافية.</p></div>`));
      Number.isFinite(best) ? Sound.ok() : Sound.bad();
      $('[data-r]', st).appendChild(nextBtn(next));
    };
  }, again, { turnBased: false });
}

/* ---------- أعلى أو أقل ---------- */
function runHiLo(body, meta, game, cfg, again) {
  const pool = window.BANK.estimate.filter(x => Number(x.a) >= 4);
  loop(body, meta, cfg.turns * App.teams.length, ({ turn, award, next }) => {
    const x = App.draw(game.id, pool), a = Number(x.a);
    let ref; do { ref = Math.round(a * (0.55 + Math.random() * 0.9)); } while (ref === a || ref <= 0);
    const st = h(`<div class="stage"><div class="row"><span class="pill">يجيب: ${teamName(turn)}</span></div>
      <div class="card qbox">${esc(x.q)}<span class="meta" style="margin-top:12px;font-size:20px">هل الإجابة أعلى أم أقل من <b class="num" style="color:var(--gold);font-size:30px">${fmtNum(ref)}</b>؟</span></div>
      <div class="options"><button class="opt" data-v="hi"><span class="k">▲</span>أعلى</button><button class="opt" data-v="lo"><span class="k">▼</span>أقل</button></div>
      <div class="verdict"></div><div data-n></div></div>`);
    body.appendChild(st);
    $$('.opt', st).forEach(b => b.onclick = () => {
      if ($('.opt[disabled]', st)) return;
      const ok = (b.dataset.v === 'hi') === (a > ref);
      $$('.opt', st).forEach(o => o.disabled = true); b.classList.add(ok ? 'right' : 'wrong');
      $('.verdict', st).className = 'verdict ' + (ok ? 'ok' : 'bad'); $('.verdict', st).innerHTML = `الإجابة: <span class="num">${fmtNum(a)}</span>`;
      ok ? (Sound.ok(), award(turn, 1)) : Sound.bad();
      $('[data-n]', st).appendChild(nextBtn(next));
    });
  }, again);
}

/* ---------- إجابات الناس ---------- */
function runFamily(body, meta, game, cfg, again) {
  const pool = window.BANK.family;
  loop(body, meta, cfg.turns * App.teams.length, ({ turn, award, next }) => {
    const x = App.draw(game.id, pool);
    const found = new Set(); let strikes = 0, cur = turn, stealing = false, over = false;
    const st = h(`<div class="stage"><div class="row"><span class="pill" data-who></span><span class="spacer"></span><span class="pill">كل إجابة مكشوفة = نقطة</span></div>
      <div class="card qbox">${esc(x.q)}</div><div class="board">${x.answers.map((_, k) => `<div class="slot hid" data-k="${k}"><span>${k + 1}</span><span>؟</span></div>`).join('')}</div>
      <div class="strikes"></div><div data-j></div>
      <div class="row center" data-m><button class="btn bad" data-x>إجابة غير موجودة ✘</button><button class="btn ghost" data-end>كشف الكل</button></div><div data-n></div></div>`);
    body.appendChild(st);
    const who = () => { $('[data-who]', st).innerHTML = stealing ? `فرصة سرقة واحدة: ${teamName(cur)}` : `الدور: ${teamName(cur)}`; App.setTurn(cur); };
    const finish = () => {
      over = true; App.setTurn(-1);
      x.answers.forEach((a, k) => { if (!found.has(k)) { const s = $(`[data-k="${k}"]`, st); s.className = 'slot missed'; s.innerHTML = `<span>${k + 1}</span><span>${esc(a)}</span>`; } });
      ['[data-j]', '[data-m]'].forEach(s => $(s, st).classList.add('hidden')); $('[data-n]', st).appendChild(nextBtn(next));
    };
    const strike = () => {
      if (over) return; Sound.bad();
      if (stealing) return finish();
      strikes++; $('.strikes', st).textContent = '✘'.repeat(strikes);
      if (strikes >= 3) { if (App.teams.length > 1) { stealing = true; cur = (cur + 1) % App.teams.length; who(); } else finish(); }
    };
    who();
    const j = judgeBox(() => ({ a: '', al: [] }), () => { }, U('اكتب إجابة الفريق…'));
    // نستبدل المحكّم الافتراضي بمطابقة ضد كل الإجابات
    const inp = $('input', j), v = $('.verdict', j);
    const check = () => {
      if (over || !inp.value.trim()) return;
      const k = x.answers.findIndex((a, idx) => !found.has(idx) && Ar.match(inp.value, a).ok);
      const dup = x.answers.findIndex((a, idx) => found.has(idx) && Ar.match(inp.value, a).ok);
      if (k >= 0) {
        found.add(k); Sound.ok(); award(cur, 1);
        const s = $(`[data-k="${k}"]`, st); s.className = 'slot shown'; s.innerHTML = `<span>${k + 1}</span><span>${esc(x.answers[k])}</span>`;
        v.className = 'verdict ok'; v.textContent = '✔ ' + x.answers[k];
        if (stealing || found.size === x.answers.length) finish();
      } else if (dup >= 0) { v.className = 'verdict near'; v.textContent = 'مكشوفة من قبل — جرّبوا غيرها'; }
      else { v.className = 'verdict bad'; v.textContent = '✘ ليست في القائمة'; strike(); }
      inp.value = ''; inp.focus();
    };
    $('button', j).onclick = check; inp.onkeydown = e => { if (e.key === 'Enter') check(); };
    $('[data-j]', st).appendChild(j);
    $('[data-x]', st).onclick = strike; $('[data-end]', st).onclick = finish; inp.focus();
  }, again);
}

/* ---------- مين الجاسوس ---------- */
function runSpy(body, meta, game, cfg) {
  const x = App.draw(game.id, window.BANK.spy);
  // نستخدم أسماء الحاضرين إن وُجد ثلاثة على الأقل، وإلا أرقامًا حسب الإعداد
  const ppl = App.people(), named = ppl.length >= 3;
  const N = named ? ppl.length : cfg.players, spy = rand(N); let k = 0;
  const who = i => named ? esc(ppl[i].n) + (App.isTeams ? ` <small class="note">(${esc(ppl[i].team.name)})</small>` : '') : 'اللاعب رقم ' + (i + 1);
  const step = () => {
    body.innerHTML = '';
    if (k >= N) return discuss();
    const st = h(`<div class="stage" style="max-width:640px;margin:0 auto"><div class="row center"><span class="pill">${k + 1} من ${N}</span></div>
      <div class="reveal" tabindex="0">مرّر الجهاز إلى ${who(k)}<br><small class="note">اضغط مطوّلًا لرؤية سؤالك سرًا</small></div>
      <div class="row center"><button class="btn primary big" data-next disabled>رأيته — أخفِ ومرّر</button></div></div>`);
    body.appendChild(st);
    const rv = $('.reveal', st), q = k === spy ? x.other : x.q;
    const on = e => { e.preventDefault(); rv.classList.add('on'); rv.innerHTML = esc(q); $('[data-next]', st).disabled = false; };
    const off = () => { rv.classList.remove('on'); rv.innerHTML = 'تم الإخفاء ✓'; };
    rv.addEventListener('pointerdown', on); rv.addEventListener('pointerup', off); rv.addEventListener('pointerleave', off);
    rv.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') on(e); }); rv.addEventListener('keyup', off);
    $('[data-next]', st).onclick = () => { k++; step(); };
  };
  const discuss = () => {
    const st = h(`<div class="stage" style="text-align:center"><h2>كل لاعب يقول إجابته بصوت عالٍ، ثم ناقشوا وصوّتوا</h2>
      <div class="row center" data-t></div><div class="card qbox">السؤال الأصلي: ${esc(x.q)}</div>
      <div class="row center"><button class="btn primary big" data-rev>اكشف الجاسوس</button></div><div data-r></div></div>`);
    body.appendChild(st);
    countdown($('[data-t]', st), cfg.secs, { warnAt: 10 });
    $('[data-rev]', st).onclick = () => {
      $('[data-rev]', st).disabled = true; Sound.boom();
      $('[data-r]', st).appendChild(h(`<div class="card"><h1>🕵️ الجاسوس: <span style="color:var(--gold)">${who(spy)}</span></h1>
        <p>سؤاله كان: «${esc(x.other)}»</p><p class="note">${U('امنحوا النقاط يدويًا: للفريق الذي كشفه، أو لفريق الجاسوس إن نجا.')}</p></div>`));
      $('[data-r]', st).appendChild(teamButtons('+1 لـ', i => App.award(i, 1)));
      $('[data-r]', st).appendChild(nextBtn(() => runSpy(body, meta, game, cfg), 'جولة جديدة'));
    };
  };
  step();
}

/* ---------- بدون كلام ---------- */
function runCharades(body, meta, game, cfg) {
  const gained = App.teams.map(() => 0); let ti = 0;
  const turnIntro = () => {
    if (ti >= App.teams.length) { App.setTurn(-1); return endScreen(body, gained, () => runCharades(body, meta, game, cfg)); }
    App.setTurn(ti); body.innerHTML = '';
    const actor = App.nextMember(ti);
    const how = App.isTeams
      ? `${actor ? `الممثل: <b>${esc(actor)}</b>. ` : 'ممثل واحد من الفريق. '}يرى الكلمة ويمثلها بلا كلام ولا حروف، وزملاؤه يخمّنون.`
      : 'أنت الممثل: مثّل الكلمة بلا كلام، والبقية يخمّنون. كل كلمة يعرفونها نقطة لك.';
    body.appendChild(h(`<div class="stage" style="text-align:center"><h2>دور ${teamName(ti)}</h2><p class="lead">${how} المدة ${cfg.secs} ثانية.</p>${nextBtn(play, 'ابدأ').outerHTML}</div>`));
    $('button', body).onclick = play;
  };
  const play = () => {
    let score = 0, skipped = 0, word; const log = [];
    body.innerHTML = '';
    const st = h(`<div class="stage"><div class="row"><span class="pill">${teamName(ti)} · صحيح: <b class="num" data-s>0</b></span><span class="spacer"></span><div data-t></div></div>
      <div class="card qbox" data-w style="font-size:clamp(30px,6vw,56px)"></div>
      <div class="row center"><button class="btn ok big" data-ok>صحيح ✔</button><button class="btn big" data-skip>تخطٍّ</button></div></div>`);
    body.appendChild(st);
    const nw = () => { word = App.draw(game.id, window.BANK.charades, w => w); $('[data-w]', st).textContent = word; };
    nw();
    const end = () => {
      if (score) { App.award(ti, score); gained[ti] += score; }
      body.innerHTML = '';
      body.appendChild(h(`<div class="card"><h2>${teamName(ti)}: <span class="num">${score}</span> صحيحة، <span class="num">${skipped}</span> تخطٍّ</h2><p class="note">${log.map(esc).join(' · ')}</p></div>`));
      ti++; body.appendChild(nextBtn(turnIntro, ti < App.teams.length ? U('الفريق التالي') : 'النتيجة'));
    };
    countdown($('[data-t]', st), cfg.secs, { onEnd: end, warnAt: 10 });
    $('[data-ok]', st).onclick = () => { score++; log.push('✔ ' + word); $('[data-s]', st).textContent = score; Sound.ok(); nw(); };
    $('[data-skip]', st).onclick = () => { skipped++; log.push('↷ ' + word); Sound.tick(); nw(); };
  };
  turnIntro();
}

/* ---------- القنبلة ---------- */
function runBomb(body, meta, game, cfg) {
  const cat = App.draw(game.id, window.BANK.categories, c => c);
  App.setTurn(-1); body.innerHTML = '';
  const st = h(`<div class="stage" style="text-align:center"><div class="card qbox"><span class="meta">التصنيف</span>${esc(cat)}</div>
    <div class="bomb">${ICONS.bomb}</div><p class="lead">قل كلمة من التصنيف ثم مرّر الجهاز بسرعة. لا يُسمح بالتكرار. المؤقت مخفي!</p>
    <div class="row center" data-m><button class="btn primary big" data-go>أشعل الفتيل</button><button class="btn" data-other>تصنيف آخر</button></div><div data-r></div></div>`);
  body.appendChild(st);
  $('[data-other]', st).onclick = () => runBomb(body, meta, game, cfg);
  $('[data-go]', st).onclick = () => {
    $('[data-m]', st).classList.add('hidden');
    const fuse = (cfg.min + rand((cfg.max - cfg.min) * 1000 + 1) / 1000) * 1000, t0 = performance.now();
    const bomb = $('.bomb', st); bomb.classList.add('tick');
    let stop = false, last = 0;
    const loopF = now => {
      if (stop) return; const el = now - t0;
      const gap = 700 - 520 * Math.min(1, el / fuse); // يتسارع التكتكة
      if (now - last > gap) { last = now; Sound.tick(); }
      if (el >= fuse) {
        bomb.classList.remove('tick'); bomb.classList.add('boom'); bomb.innerHTML = ICON_BOOM; Sound.boom();
        $('[data-r]', st).appendChild(h(`<h2>${U('انفجرت! عند أي فريق؟')}</h2>`));
        $('[data-r]', st).appendChild(teamButtons('', i => { App.teams.forEach((_, k) => k !== i && App.award(k, 1, true)); toast(U('نقطة لكل الفرق الأخرى')); $('[data-r]', st).innerHTML = ''; $('[data-r]', st).appendChild(nextBtn(() => runBomb(body, meta, game, cfg), 'جولة جديدة')); }));
        return;
      }
      requestAnimationFrame(loopF);
    };
    requestAnimationFrame(loopF);
    App.onLeave(() => stop = true);
  };
}

/* ---------- خلك مختلف: الجهاز يمر على الجميع، كل واحد يكتب سرًا ثم تنكشف الإجابات معًا ---------- */
function runUnique(body, meta, game, cfg, again) {
  const N = App.teams.length;
  loop(body, meta, cfg.rounds, ({ award, next }) => {
    App.setTurn(-1);
    const x = App.draw(game.id, window.UNIQUE, y => y.c), subs = []; let k = 0;
    const ask = () => {
      body.innerHTML = ''; if (k >= N) return review();
      const i = k, member = App.isTeams ? App.nextMember(i) : ''; App.setTurn(i);
      const st = h(`<div class="stage" style="max-width:640px;margin:0 auto;text-align:center"><div class="row center"><span class="pill"><b class="num">${k + 1}</b> من <b class="num">${N}</b></span></div>
        <h2>مرّر الجهاز إلى ${teamName(i)}${member ? ` — يكتب <b>${esc(member)}</b>` : ''}</h2><p class="lead">لا تخلي أحد يشوف الشاشة! عندك ${cfg.secs} ثانية بعد الضغط.</p>
        <div class="row center"><button class="btn primary big" data-ready>أنا جاهز</button></div></div>`);
      body.appendChild(st); $('[data-ready]', st).onclick = () => write(i);
    };
    const write = i => {
      body.innerHTML = '';
      const st = h(`<div class="stage" style="max-width:640px;margin:0 auto"><div class="row"><span class="pill">يكتب: ${teamName(i)}</span><span class="spacer"></span><div data-t></div></div>
        <div class="card qbox"><span class="meta">اكتب إجابة صحيحة لا يكتبها غيرك!</span>${esc(x.c)}</div>
        <div class="judge"><input type="text" autocomplete="off" placeholder="إجابتك" enterkeyhint="send"><button class="btn primary">أرسل وأخفِ</button></div></div>`);
      body.appendChild(st);
      const inp = $('input', st); let done = false;
      const send = take => { if (done) return; done = true; t.stop(); const v = inp.value.trim().slice(0, 40); if (take && v) subs.push({ i, text: v }); k++; ask(); };
      const t = countdown($('[data-t]', st), cfg.secs, { onEnd: () => send(false) }); // ما لم يُرسل قبل انتهاء الوقت لا يُحسب
      $('button', st).onclick = () => { if (inp.value.trim()) { Sound.tick(); send(true); } };
      inp.onkeydown = e => { if (e.key === 'Enter' && inp.value.trim()) { Sound.tick(); send(true); } };
      inp.focus();
    };
    const review = () => { // توحيد طرق الكتابة: ما في القائمة يُردّ إلى صيغته، وغيره يُقارن ببعضه
      App.setTurn(-1);
      const items = x.i, unk = [];
      const list = subs.map(s => {
        const r = Ar.match(s.text, items[0], items.slice(1)); let key;
        if (r.ok) key = 'k:' + r.target;
        else { const u = unk.find(u => Ar.match(s.text, u.text).ok); key = u ? u.key : 'u:' + unk.length; if (!u) unk.push({ text: s.text, key }); }
        return { ...s, known: r.ok, std: r.ok ? r.target : '', key, ok: true };
      });
      const st = h(`<div class="stage"><div class="card qbox"><span class="meta">الفئة</span>${esc(x.c)}</div><div data-l></div><div data-v></div><div data-n></div></div>`);
      body.appendChild(st);
      let judged = false;
      const draw = () => {
        const L = $('[data-l]', st);
        if (!list.length) { L.innerHTML = '<p class="note" style="text-align:center">لم يكتب أحد إجابة في الوقت</p>'; return; }
        const tag = s => !judged ? (s.ok ? (s.known ? '' : '<small>(ليست في القائمة)</small>') : '<small>مرفوضة</small>')
          : s.st === 'win' ? '<b style="color:var(--ok)">✓ منفرد +1</b>' : s.st === 'dup' ? '<b style="color:var(--bad)">✗ مكررة</b>' : '<b style="color:var(--bad)">✗ غير صحيحة</b>';
        L.innerHTML = `<div class="blist">${list.map((s, n) => { const t = App.teams[s.i]; return `<div class="brow ${(judged ? s.st === 'win' : s.ok) ? '' : 'foul'}" style="--c:${t.color}" data-row="${n}" ${judged ? '' : 'role="button" tabindex="0"'}>
          <b>${esc(t.name)}</b><span class="spacer"></span><span>«${esc(s.text)}»</span>${s.std && Ar.core(s.std) !== Ar.core(s.text) ? `<small>= ${esc(s.std)}</small>` : ''}${tag(s)}</div>`; }).join('')}</div>`;
        if (!judged) $$('[data-row]', L).forEach(r => r.onclick = () => { const s = list[+r.dataset.row]; s.ok = !s.ok; draw(); });
      };
      const finish = () => {
        judged = true; const cnt = {}, won = [];
        list.forEach(s => { if (s.ok) cnt[s.key] = (cnt[s.key] || 0) + 1; });
        list.forEach(s => { s.st = !s.ok ? 'bad' : cnt[s.key] > 1 ? 'dup' : 'win'; if (s.st === 'win') { won.push(s.i); award(s.i, 1); } });
        list.sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0); draw();
        const miss = App.teams.map((_, i) => i).filter(i => !subs.some(s => s.i === i));
        $('[data-v]', st).innerHTML = `<div class="verdict ${won.length ? 'ok' : 'bad'}">${won.length ? `🎯 انفرد بإجابته: ${won.map(teamName).join('، ')} (+1)` : 'لم ينفرد أحد هذه الجولة'}</div>${miss.length ? `<p class="note" style="text-align:center">لم يكتب في الوقت: ${miss.map(teamName).join('، ')}</p>` : ''}`;
        won.length ? Sound.ok() : Sound.bad(); $('[data-n]', st).innerHTML = ''; $('[data-n]', st).appendChild(nextBtn(next));
      };
      draw();
      if (list.some(s => !s.known)) { // إجابة خارج القائمة: مقبولة، ويمكن رفضها بلمسة قبل الاعتماد
        $('[data-v]', st).innerHTML = '<p class="note" style="text-align:center">اضغط على أي إجابة خاطئة لرفضها، ثم «اعتمد»</p>';
        $('[data-n]', st).appendChild(nextBtn(finish, 'اعتمد ✔'));
      } else finish();
    };
    ask();
  }, again, { turnBased: false });
}

/* ---------- سجل الألعاب ---------- */
const B = window.BANK;
window.PARTY_GAMES = [
  { id: 'unique', name: 'خلك مختلف', icon: '🎯', short: 'فكّر مثل ما تبي، بس لا تفكّر مثل غيرك!', rules: 'تظهر فئة، مثل «مدينة سعودية»، ويمر الجهاز على الجميع: كل فريق يكتب إجابة صحيحة سرًا. ثم تنكشف الإجابات معًا: الصحيحة التي لم يكتبها غيرك نقطة، والمكررة أو الخاطئة أو المتأخرة لا شيء. التحكيم يوحّد طرق الكتابة («أبها» و«ابها»).',
    pool: () => window.UNIQUE, fields: () => [{ ...ROUNDS, label: 'عدد الجولات', def: 7, opts: [[3, '3'], [5, '5'], [7, '7'], [10, '10']] }, { ...SECS, def: 15, opts: [[10, '10 ث'], [15, '15 ث'], [20, '20 ث'], [30, '30 ث']] }],
    run(b, m, cfg, again) { runUnique(b, m, this, cfg, again); } },
  { id: 'quiz', name: 'أسئلة عامة', icon: '❓', short: 'اختيار من متعدد مع فرصة سرقة', rules: 'سؤال لكل فريق بالدور مع أربعة خيارات. الإجابة الخاطئة تمنح الفريق التالي فرصة سرقة بنقطة واحدة.',
    pool: cfg => MC.all().filter(x => (cfg.diff === 'all' || x.d === cfg.diff) && (cfg.cat === 'all' || x.c === cfg.cat)),
    fields: () => [TURNS(), DIFFF, { k: 'cat', label: 'التصنيف', def: 'all', opts: [['all', 'الكل'], ...[...new Set(MC.all().map(x => x.c))].map(c => [c, c])] }, SECS, { k: 'scoring', label: 'النقاط', def: 'diff', opts: [['diff', 'حسب الصعوبة 1–3'], ['flat', 'نقطة لكل سؤال']] }],
    run(b, m, cfg, again) { runMC(b, m, this, cfg, this.pool(cfg), again); } },
  { id: 'truefalse', name: 'صح أو خطأ', icon: '⚖', short: 'قرار سريع: صح أم خطأ؟', rules: 'عبارة واحدة لكل فريق بالدور؛ اختر صح أو خطأ قبل انتهاء الوقت.',
    pool: () => B.truefalse.map(x => ({ q: x.q.replace(/^صح أم خطأ:\s*/, ''), a: Ar.norm(x.a).startsWith('صح') ? 'صح' : 'خطأ', o: ['صح', 'خطأ'], d: x.d, c: 'صح أو خطأ' })),
    fields: () => [TURNS(), { ...SECS, def: 15 }], run(b, m, cfg, again) { runMC(b, m, this, { ...cfg, scoring: 'flat' }, this.pool(), again); } },
  { id: 'link', name: 'وش الرابط؟', icon: '🔗', short: 'أربع كلمات يجمعها شيء واحد', rules: 'أربع كلمات بينها رابط مشترك. للفريق صاحب الدور نقطتان، وإن أخطأ تنتقل الفرصة للفريق التالي بنقطة.',
    pool: () => B.link, fields: () => [TURNS(), SECS], run(b, m, cfg, again) { runOpen(b, m, this, cfg, B.link, again, { prefix: 'ما الرابط بين:', hint: x => `يبدأ بحرف «${Ar.core(x.a)[0]}» وطوله ${Ar.core(x.a).replace(/ /g, '').length} أحرف` }); } },
  { id: 'proverb', name: 'كمّل المثل', icon: '📜', short: 'أكمل المثل العربي', rules: 'يظهر بداية المثل، وأكملوه. التحكيم الآلي يتسامح مع الهمزات والتشكيل.',
    pool: () => B.proverb, fields: () => [TURNS(), SECS], run(b, m, cfg, again) { runOpen(b, m, this, cfg, B.proverb, again, { prefix: 'أكمل المثل', hint: x => `أول كلمة: ${x.a.split(' ')[0].slice(0, 2)}…` }); } },
  { id: 'islamic', name: 'إسلاميات', icon: '🕌', short: 'أسئلة دينية بإجابة مفتوحة', rules: 'أسئلة في السيرة والقرآن والفقه الميسّر بإجابة مفتوحة.',
    pool: () => B.islamic, fields: () => [TURNS(), SECS], run(b, m, cfg, again) { runOpen(b, m, this, cfg, B.islamic, again, { hint: x => `عدد كلمات الإجابة: ${x.a.split(' ').length}` }); } },
  { id: 'who', name: 'مين أنا؟', icon: '🎭', short: 'تلميحات تنكشف تدريجيًا', rules: 'تنكشف التلميحات واحدًا تلو الآخر. كلما أجبتم مبكرًا زادت النقاط.',
    pool: () => B.who, fields: () => [{ ...ROUNDS, def: 5 }], run(b, m, cfg, again) { runClues(b, m, this, cfg, B.who, again); } },
  { id: 'career', name: 'مسيرة لاعب', icon: '⚽', short: 'خمّن اللاعب من أنديته', rules: 'تظهر أندية اللاعب بالترتيب الزمني. أي فريق يعرفه أولًا يأخذ نقاط التلميحات المتبقية.',
    pool: () => B.career, fields: () => [{ ...ROUNDS, def: 5, opts: [[3, '3'], [5, '5'], [8, '8'], [12, '12']] }], run(b, m, cfg, again) { runClues(b, m, this, cfg, B.career, again); } },
  { id: 'estimate', name: 'قدّرها', icon: '≈', short: 'الأقرب للرقم الصحيح يفوز', rules: 'كل فريق يكتب تقديره سرًا. الأقرب يفوز بنقطة، والإصابة التامة بنقطة إضافية. تُعرض نسبة الخطأ بدقة.',
    pool: () => B.estimate, fields: () => [{ ...ROUNDS, def: 5 }], run(b, m, cfg, again) { runEstimate(b, m, this, cfg, again); } },
  { id: 'hilo', name: 'أعلى أو أقل', icon: '↕', short: 'هل الرقم الحقيقي أعلى أم أقل؟', rules: 'نعرض رقمًا مرجعيًا، وعلى الفريق أن يقرر: هل الإجابة الحقيقية أعلى منه أم أقل؟',
    pool: () => B.estimate, fields: () => [TURNS(3)], run(b, m, cfg, again) { runHiLo(b, m, this, cfg, again); } },
  { id: 'family', name: 'إجابات الناس', icon: '👥', short: 'اكشفوا الإجابات الست', rules: 'لكل سؤال ست إجابات شائعة مخفية. الفريق صاحب الدور يخمّن حتى ثلاثة أخطاء، ثم فرصة سرقة واحدة للفريق التالي.',
    pool: () => B.family, fields: () => [TURNS(1)], run(b, m, cfg, again) { runFamily(b, m, this, cfg, again); } },
  { id: 'spy', name: 'مين الجاسوس؟', icon: '🕵️', short: 'سؤال مختلف لشخص واحد', rules: 'مرّروا الجهاز؛ كل لاعب يرى سؤاله سرًا، لكن لاعبًا واحدًا يرى سؤالًا مختلفًا. أجيبوا بصوت عالٍ ثم اكشفوا الجاسوس.',
    pool: () => B.spy, fields: () => [{ k: 'players', label: 'عدد اللاعبين', def: 5, opts: [3, 4, 5, 6, 7, 8, 10, 12].map(n => [n, String(n)]) }, { k: 'secs', label: 'وقت النقاش', def: 120, opts: [[60, 'دقيقة'], [120, 'دقيقتان'], [180, '3 دقائق']] }], run(b, m, cfg) { runSpy(b, m, this, cfg); } },
  { id: 'charades', name: 'بدون كلام', icon: '🤐', short: 'مثّلها بصمت', rules: 'كل فريق يمثل أكبر عدد من الكلمات في الوقت المحدد. كل كلمة صحيحة نقطة.',
    pool: () => B.charades, fields: () => [{ k: 'secs', label: 'مدة الدور', def: 60, opts: [[45, '45 ث'], [60, '60 ث'], [90, '90 ث']] }], run(b, m, cfg) { runCharades(b, m, this, cfg); } },
  { id: 'bomb', name: 'القنبلة', icon: '💣', short: 'مرّر قبل أن تنفجر', rules: 'تصنيف واحد وقنبلة بمؤقت مخفي. قل كلمة ومرّر الجهاز. من تنفجر عنده يخسر، وتأخذ بقية الفرق نقطة.',
    pool: () => B.categories, fields: () => [{ k: 'min', label: 'أقل مدة', def: 20, opts: [[10, '10 ث'], [20, '20 ث'], [30, '30 ث']] }, { k: 'max', label: 'أطول مدة', def: 50, opts: [[40, '40 ث'], [50, '50 ث'], [70, '70 ث']] }], run(b, m, cfg) { runBomb(b, m, this, cfg); } },
];
window.PARTY_GAMES.forEach(g => { g.icon = ICONS[g.id] || g.icon; g.count = cfg => App.remaining(g.id, g.pool(cfg), x => typeof x === 'string' ? x : (g.id === 'who' || g.id === 'career') ? x.a : g.id === 'unique' ? x.c : x.q); });

App.routes.party = (view, { id }) => {
  const g = window.PARTY_GAMES.find(x => x.id === id);
  if (!g) {
    const { body } = gameShell(view, { title: 'لمّة أحمد', icon: ICONS.party });
    body.appendChild(h(`<div class="grid">${window.PARTY_GAMES.map(x => `<button class="card tile mini" data-id="${x.id}"><span class="ic">${x.icon}</span><span class="tx"><b>${esc(x.name)}</b><small>${esc(x.short)}</small></span></button>`).join('')}</div>`));
    $$('[data-id]', body).forEach(b => b.onclick = () => App.go('party', { id: b.dataset.id }));
    return;
  }
  const { body, meta } = gameShell(view, { title: g.name, icon: g.icon, back: 'party' });
  const start = cfg => {
    if (g.id === 'bomb' && cfg.min >= cfg.max) return toast('أقل مدة يجب أن تكون أصغر من أطول مدة');
    if (!g.pool(cfg).length) return toast('لا توجد أسئلة بهذه الإعدادات');
    if (g.id === 'unique' && App.teams.length < 2) return toast(U('نحتاج فريقين على الأقل'));
    g.run(body, meta, cfg, () => settingsCard(body, g, g.fields(), start));
  };
  settingsCard(body, g, g.fields(), start);
};
