/* ألعاب اللعب الجماعي المتصل: لمّة أحمد (13 لعبة) وتحدي الوقت.
   كل لعبة كائن فيه:
   - جانب المحرك (يعمل في جهاز شاشة العرض فقط): start / next / msg / cmd / onDeadline / resume — تستقبل X
   - جانب الواجهة (كل الأجهزة): screen (شاشة العرض والقائد) و mine (أدوات اللاعب في جواله) — تستقبل V
   المبدأ: الجميع يجيب في الوقت نفسه من جواله بدل انتظار الدور، والإجابات تُحفظ في «secret» حتى الكشف. */

const arr = x => Array.isArray(x) ? x : x && typeof x === 'object' ? Object.keys(x).sort((a, b) => a - b).map(k => x[k]) : [];
const BK = () => window.BANK;
const DPTS = { easy: 1, medium: 2, hard: 3 }, DIFF = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };
const qid = () => Math.random().toString(36).slice(2, 9);
const fmtS = ms => (ms / 1000).toFixed(3);
const fmtD = ms => `${ms >= 0 ? '+' : '−'}${Math.abs(Math.round(ms))} ms`;
const numOf = s => { const v = parseFloat(Ar.norm(String(s).replace(/[٫]/g, '.').replace(/[,،٬]/g, ''))); return Number.isFinite(v) ? v : NaN; };
const mem = {}; // حالة محلية في جهاز اللاعب (اختياره، توقيته…) بمفتاح رقم السؤال

/* ---------- خيارات الاختيار من متعدد (نفس منطق النسخة المحلية) ---------- */
const MC = (() => {
  const isNum = s => /^-?\d+(\.\d+)?$/.test(String(s).trim());
  const numWrong = a => { const n = parseFloat(a), dec = (String(a).split('.')[1] || '').length, span = Math.max(3, Math.round(Math.abs(n) * .25)), set = new Set();
    for (let t = 0; set.size < 3 && t < 200; t++) { let v = n + (rand(2) ? 1 : -1) * (1 + rand(span)); if (n > 0 && v <= 0) continue; v = Number(v.toFixed(dec)); if (v !== n) set.add(String(v)); } return [...set]; };
  let cache;
  const build = items => { const by = {}; items.forEach(x => (by[x.c] = by[x.c] || []).push(x)); const out = [];
    for (const x of items) { let w; if (isNum(x.a)) w = numWrong(x.a); else { const stem = x.q.split(' ').slice(0, 2).join(' ');
      w = [...new Set(shuffle(by[x.c].filter(y => y !== x && !isNum(y.a) && Ar.core(y.a) !== Ar.core(x.a) && y.q.startsWith(stem))).map(y => y.a))].slice(0, 3); }
      if (w.length === 3) out.push({ q: x.q, a: x.a, o: [x.a, ...w], d: x.d, c: x.c }); }
    return out; };
  return { all: () => cache || (cache = [...window.CURATED.map(x => ({ ...x, a: x.o[0] })), ...build(BK().quiz)]) };
})();

/* ---------- أدوات مشتركة ---------- */
function drawFrom(X, key, pool) { // بلا تكرار داخل الغرفة حتى تنفد المجموعة
  const S = X.S; S.usedIdx = S.usedIdx || {};
  const u = new Set(arr(S.usedIdx[key])); let idx = [...pool.keys()].filter(i => !u.has(i));
  if (!idx.length) { u.clear(); idx = [...pool.keys()]; }
  const i = idx[rand(idx.length)]; u.add(i); S.usedIdx[key] = [...u].slice(-1500); return pool[i];
}
function begin(X, id, cfg, extra = {}) { X.clearTimers(); X.S.view = 'game'; X.S.G = { id, cfg, n: 0, gain: {}, phase: 'intro', qid: qid(), ...extra }; X.sec = {}; }
function finishGame(X) { const G = X.S.G; X.clearTimers(); G.phase = 'end'; G.deadline = 0; X.clearPriv(); X.commit(); Sound.win(); }
const Fd = {
  rounds: (def = 10, o = [5, 10, 15, 20], label = 'عدد الأسئلة') => ({ k: 'rounds', label, def, opts: o.map(n => [n, String(n)]) }),
  secs: (def = 30, o = [15, 30, 45, 60], label = 'المهلة') => ({ k: 'secs', label, def, opts: o.map(n => [n, n >= 60 && n % 60 === 0 ? (n / 60) + ' د' : n + ' ث']) }),
  diff: { k: 'diff', label: 'المستوى', def: 'all', opts: [['all', 'الكل'], ['easy', 'سهل'], ['medium', 'متوسط'], ['hard', 'صعب']] },
};

/* ---------- عناصر واجهة مشتركة ---------- */
const head = (V, extra = '') => {
  const G = V.G, g = GAMES[G.id];
  return h(`<div class="ghead"><span class="gic">${ICONS[g.icon || G.id] || ''}</span><b>${esc(g.name)}</b>${extra}<span class="spacer"></span>
    <span class="tleft num" data-deadline="${G.deadline || 0}"></span></div>`);
};
const pill = t => `<span class="pill">${t}</span>`;
const pc = (V, id) => { const p = V.partById(id); return `<b style="color:${p.color}">${esc(p.name)}</b>`; };
function inputBox(V, key, ph, onSend, { num = false } = {}) {
  const f = h(`<div class="judge"><input type="text" data-keep="${key}" autocomplete="off" ${num ? 'inputmode="decimal"' : ''} placeholder="${esc(ph)}" enterkeyhint="send"><button class="btn primary">أرسل</button></div>`);
  const inp = $('input', f), go = () => { const t = inp.value.trim(); if (!t) return; onSend(t); inp.value = ''; };
  $('button', f).onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); };
  setTimeout(() => { if (!document.activeElement || document.activeElement === document.body) inp.focus(); }, 30);
  return f;
}
const waitNote = t => h(`<p class="lead" style="text-align:center;margin:6px 0">${t}</p>`);
function doneChips(V, done, label = 'أجاب') {
  const ps = V.parts();
  return h(`<div class="donechips">${ps.map(p => { const d = (done || {})[p.id]; return `<span class="dchip ${d ? 'on' : ''}" style="--c:${p.color}">${esc(p.name)} ${d ? '✓' : '…'}</span>`; }).join('')}</div>`);
}
function gainTable(V) {
  const G = V.G, ps = V.parts().slice().sort((a, b) => ((G.gain || {})[b.id] || 0) - ((G.gain || {})[a.id] || 0));
  return h(`<div class="card" style="text-align:center"><h1>🏁 انتهت الجولة</h1><table class="res"><tr><th>المشارك</th><th>نقاط هذه اللعبة</th><th>المجموع</th></tr>
    ${ps.map(p => `<tr><td style="color:${p.color};font-weight:800">${esc(p.name)}</td><td class="num">${(G.gain || {})[p.id] || 0}</td><td class="num">${(V.state.scores || {})[p.id] || 0}</td></tr>`).join('')}</table></div>`);
}

/* ============ 1) اختيار من متعدد: أسئلة عامة، صح أو خطأ، أعلى أو أقل ============ */
function mcGame(def) {
  return {
    ...def, kind: 'mc',
    start(X, cfg) { begin(X, def.id, cfg); this.next(X); },
    next(X) {
      const G = X.S.G, cfg = G.cfg;
      if (G.n >= cfg.rounds) return finishGame(X);
      const pool = def.pool(cfg); if (!pool.length) return finishGame(X);
      const x = def.prep ? def.prep(drawFrom(X, def.id + (cfg.diff || ''), pool)) : drawFrom(X, def.id + (cfg.diff || ''), pool);
      const o = x.o.length === 2 ? x.o.slice() : shuffle(x.o);
      Object.assign(G, { n: G.n + 1, qid: qid(), q: x.q, sub: x.sub || '', meta: [x.c, DIFF[x.d]].filter(Boolean).join(' · '), o, pts: cfg.scoring === 'diff' ? (DPTS[x.d] || 1) : 1, phase: 'q', done: {}, res: null });
      X.sec = { a: o.indexOf(x.a), picks: {} }; X.saveSec();
      X.deadline(cfg.secs * 1000); X.commit();
    },
    msg(X, m) {
      const G = X.S.G; if (m.type !== 'answer' || G.phase !== 'q' || m.qid !== G.qid) return;
      const part = X.partOf(m.by); if (!part || X.sec.picks[part] || !(m.k >= 0 && m.k < G.o.length)) return;
      X.sec.picks[part] = { k: m.k, uid: m.by, t: X.now() }; G.done = G.done || {}; G.done[part] = X.nameOf(m.by); X.saveSec(); X.commit();
      if (X.parts().every(p => X.sec.picks[p])) X.timer('all', 400, () => this.reveal(X));
    },
    onDeadline(X) { this.reveal(X); },
    reveal(X) {
      const G = X.S.G; if (G.phase !== 'q') return; X.clearTimers();
      const a = X.sec.a, picks = X.sec.picks || {}, res = { a, picks: {} };
      const okParts = Object.entries(picks).filter(([, p]) => p.k === a).sort((x, y) => x[1].t - y[1].t);
      for (const [part, p] of Object.entries(picks)) res.picks[part] = { k: p.k, name: X.nameOf(p.uid), ok: p.k === a };
      okParts.forEach(([part]) => X.award(part, G.pts));
      if (okParts.length && X.parts().length > 1) { res.fast = okParts[0][0]; X.award(okParts[0][0], 1); } // أسرع إجابة صحيحة +1
      G.res = res; G.phase = 'rev'; G.deadline = 0; okParts.length ? Sound.ok() : Sound.bad(); X.commit();
    },
    cmd(X, t) { if (t === 'reveal') this.reveal(X); if (t === 'next' && X.S.G.phase === 'rev') this.next(X); },
    screen(V) {
      const G = V.G, w = h(`<div class="stage gstage"></div>`);
      w.appendChild(head(V, pill(`السؤال <b class="num">${G.n}</b> من <b class="num">${G.cfg.rounds}</b>`) + (G.meta ? pill(esc(G.meta)) : '') + pill(`<b class="num">${G.pts}</b> ${G.pts === 1 ? 'نقطة' : 'نقاط'} + 1 للأسرع`)));
      w.appendChild(h(`<div class="card qbox">${esc(G.q)}${G.sub ? `<span class="meta" style="margin-top:10px;font-size:22px">${G.sub}</span>` : ''}</div>`));
      const R = G.res;
      if (!V.control && V.myPart && G.phase === 'q') return w; // الخيارات تظهر كأزرار في جوال اللاعب
      const lead = !R && V.secret && V.secret.a >= 0 ? V.secret : null; // جهاز القائد فقط: الصحيحة واختيارات كل طرف قبل الكشف
      w.appendChild(h(`<div class="options">${arr(G.o).map((o, k) => {
        const who = R ? Object.entries(R.picks || {}).filter(([, p]) => p.k === k).map(([part]) => pc(V, part)).join('، ')
          : lead ? Object.entries(lead.picks || {}).filter(([, p]) => p.k === k).map(([part]) => pc(V, part)).join('، ') : '';
        const cls = R ? (k === R.a ? 'right' : who ? 'wrong' : '') : lead && k === lead.a ? 'right' : '';
        return `<div class="opt ${cls}"><span class="k num">${k + 1}</span>${esc(o)}${who ? `<small class="who">${who}</small>` : ''}</div>`; }).join('')}</div>`));
      if (lead) w.appendChild(h(`<div class="secret"><small>للقائد فقط: الإجابة الصحيحة مظللة</small></div>`));
      if (G.phase === 'q') w.appendChild(doneChips(V, G.done));
      if (R && R.fast) w.appendChild(h(`<div class="verdict ok">⚡ أسرع إجابة صحيحة: ${pc(V, R.fast)} (+1)</div>`));
      return w;
    },
    mine(V) {
      const G = V.G, w = h(`<div class="mine"></div>`); if (G.phase !== 'q' || !V.myPart) return w;
      const done = (G.done || {})[V.myPart], my = mem[G.qid];
      if (my != null) { w.appendChild(waitNote(`اخترت: <b>${esc(G.o[my])}</b> — بانتظار الكشف`)); return w; }
      if (done) { w.appendChild(waitNote(`أجاب زميلك <b>${esc(done)}</b> عن الفريق`)); return w; }
      w.appendChild(waitNote(V.teams ? 'أول إجابة من فريقك تُعتمد' : 'اختر إجابتك'));
      const box = h(`<div class="options mineopts">${arr(G.o).map((o, k) => `<button class="opt" data-k="${k}"><span class="k num">${k + 1}</span>${esc(o)}</button>`).join('')}</div>`);
      $$('button', box).forEach(b => b.onclick = () => { mem[G.qid] = +b.dataset.k; V.send('answer', { k: +b.dataset.k, qid: G.qid }); Sound.tick(); V.redraw(); });
      w.appendChild(box); return w;
    },
    ctrl(V) { const p = V.G.phase; return p === 'q' ? [['اكشف الآن', '', 'reveal']] : p === 'rev' ? [[V.G.n >= V.G.cfg.rounds ? 'النتيجة' : 'السؤال التالي ←', 'primary big', 'next']] : []; },
  };
}

/* ============ 2) إجابة مكتوبة: وش الرابط، كمّل المثل، إسلاميات ============ */
function openGame(def) {
  return {
    ...def, kind: 'open',
    start(X, cfg) { begin(X, def.id, cfg); this.next(X); },
    next(X) {
      const G = X.S.G, cfg = G.cfg; if (G.n >= cfg.rounds) return finishGame(X);
      const x = drawFrom(X, def.id, def.pool());
      Object.assign(G, { n: G.n + 1, qid: qid(), q: x.q, prefix: def.prefix || '', val: 2, hint: '', canHint: !!def.hint, phase: 'q', sub: {}, list: null, res: null });
      X.sec = { a: x.a, al: arr(x.al), hint: def.hint ? def.hint(x) : '', subs: {} }; X.saveSec();
      X.deadline(cfg.secs * 1000); X.commit();
    },
    msg(X, m) {
      const G = X.S.G; if (m.type !== 'answer' || G.phase !== 'q' || m.qid !== G.qid) return;
      const part = X.partOf(m.by); if (!part || X.sec.subs[m.by]) return;
      X.sec.subs[m.by] = { text: String(m.text).slice(0, 80), t: X.now() }; G.sub = G.sub || {}; G.sub[m.by] = X.nameOf(m.by); X.saveSec(); X.commit();
      if (X.eligible().every(u => X.sec.subs[u])) X.timer('all', 300, () => this.close(X));
    },
    onDeadline(X) { this.close(X); },
    close(X) { // إغلاق الاستقبال ثم التحكيم: آلي، أو مراجعة القائد
      const G = X.S.G; if (G.phase !== 'q') return; X.clearTimers();
      G.list = Object.entries(X.sec.subs || {}).sort((a, b) => a[1].t - b[1].t).map(([uid, s]) => { const r = Ar.match(s.text, X.sec.a, X.sec.al); return { uid, name: X.nameOf(uid), part: X.partOf(uid) || '', text: s.text, ok: r.ok, lv: r.level }; });
      G.deadline = 0;
      if (X.leaderOn() && G.list.length) { G.phase = 'judge'; return X.commit(); }
      this.final(X);
    },
    final(X) {
      const G = X.S.G, list = arr(G.list), won = [];
      for (const s of list) if (s.ok && s.part && !won.includes(s.part)) won.push(s.part); // الترتيب بزمن الإرسال
      won.forEach(p => X.award(p, G.val)); if (won.length && X.parts().length > 1) X.award(won[0], 1);
      G.res = { a: X.sec.a, won, fast: won[0] || '' }; G.phase = 'rev'; won.length ? Sound.ok() : Sound.bad(); X.commit();
    },
    cmd(X, t, d) {
      const G = X.S.G;
      if (t === 'hint' && G.phase === 'q' && X.sec.hint) { G.hint = X.sec.hint; G.val = 1; X.commit(); }
      if (t === 'reveal' && G.phase === 'q') this.close(X);
      if (t === 'mark' && G.phase === 'judge') { const s = arr(G.list).find(x => x.uid === d.uid); if (s) { s.ok = !!d.ok; G.list = arr(G.list); X.commit(); } }
      if (t === 'confirm' && G.phase === 'judge') this.final(X);
      if (t === 'next' && G.phase === 'rev') this.next(X);
    },
    screen(V) {
      const G = V.G, w = h(`<div class="stage gstage"></div>`);
      w.appendChild(head(V, pill(`السؤال <b class="num">${G.n}</b> من <b class="num">${G.cfg.rounds}</b>`) + pill(`<b class="num">${G.val}</b> نقطة + 1 للأسرع`)));
      w.appendChild(h(`<div class="card qbox">${G.prefix ? `<span class="meta">${esc(G.prefix)}</span>` : ''}${esc(G.q)}</div>`));
      if (G.hint) w.appendChild(h(`<p class="hintline">💡 ${esc(G.hint)}</p>`));
      if (G.phase === 'q') { const n = Object.keys(G.sub || {}).length; w.appendChild(h(`<div class="donechips">${Object.values(G.sub || {}).map(x => `<span class="dchip on">${esc(x)} ✓</span>`).join('')}${n ? '' : '<span class="note">بانتظار الإجابات…</span>'}</div>`)); }
      if (G.list && G.phase !== 'q') w.appendChild(answersList(V, G.phase === 'judge' && V.control));
      if (G.phase === 'judge') w.appendChild(h(`<p class="note" style="text-align:center">${V.control ? 'راجع الحكم الآلي واضغط على أي إجابة لعكسه، ثم «اعتمد»' : 'القائد يراجع الإجابات…'}</p>`));
      if (G.res) w.appendChild(h(`<div class="answer">${esc(G.res.a)}</div>`));
      if (G.res && G.res.fast) w.appendChild(h(`<div class="verdict ok">⚡ أول إجابة صحيحة: ${pc(V, G.res.fast)} (+1)</div>`));
      if (V.control && V.secret && V.secret.a && G.phase === 'q') w.appendChild(h(`<div class="secret">الإجابة: <b>${esc(V.secret.a)}</b></div>`));
      return w;
    },
    mine(V) {
      const G = V.G, w = h(`<div class="mine"></div>`); if (G.phase !== 'q' || !V.myPart) return w;
      if ((G.sub || {})[V.me]) { w.appendChild(waitNote(`أرسلت: «${esc(mem[G.qid] || '')}» — بانتظار الكشف`)); return w; }
      w.appendChild(inputBox(V, 'oa', 'اكتب إجابتك', t => { mem[G.qid] = t; V.send('answer', { text: t, qid: G.qid }); }));
      w.appendChild(h(`<p class="note" style="text-align:center;margin:0">إجابة واحدة فقط${V.teams ? '، وتكفي إجابة صحيحة واحدة من الفريق' : ''}</p>`));
      return w;
    },
    ctrl(V) { const G = V.G; return G.phase === 'q' ? [...(G.canHint && !G.hint ? [['تلميح (النقاط 1)', '', 'hint']] : []), ['أغلق الاستقبال', '', 'reveal']] : G.phase === 'judge' ? [['اعتمد ✔', 'primary big', 'confirm']] : G.phase === 'rev' ? [[G.n >= G.cfg.rounds ? 'النتيجة' : 'السؤال التالي ←', 'primary big', 'next']] : []; },
  };
}
function answersList(V, editable) {
  const G = V.G, list = arr(G.list);
  if (!list.length) return h(`<p class="note" style="text-align:center">لم يُرسل أحد إجابة</p>`);
  const w = h(`<div class="blist">${list.map(s => { const p = V.partById(s.part); return `<div class="brow ${s.ok ? '' : 'foul'}" style="--c:${p.color}" data-uid="${esc(s.uid)}" ${editable ? 'role="button" tabindex="0"' : ''}>
    <span class="rk">${s.ok ? '✔' : '✘'}</span><b>${esc(s.name)}</b>${V.teams ? `<small>${esc(p.name)}</small>` : ''}<span class="spacer"></span><span>«${esc(s.text)}»</span>${s.lv === 'near' ? '<small>(قريبة)</small>' : ''}</div>`; }).join('')}</div>`);
  if (editable) $$('[data-uid]', w).forEach(r => r.onclick = () => V.act('mark', { uid: r.dataset.uid, ok: r.classList.contains('foul') }));
  return w;
}

/* ============ 3) قدّرها: الأقرب للرقم ============ */
const estimate = {
  id: 'estimate', name: 'قدّرها', short: 'الأقرب للرقم الصحيح يفوز', rules: 'كل مشارك يكتب تقديره سرًا من جواله. الأقرب يأخذ نقطة، والإصابة التامة نقطة إضافية.',
  fields: () => [Fd.rounds(5, [3, 5, 8, 10]), Fd.secs(30, [20, 30, 45])],
  start(X, cfg) { begin(X, 'estimate', cfg); this.next(X); },
  next(X) {
    const G = X.S.G; if (G.n >= G.cfg.rounds) return finishGame(X);
    const x = drawFrom(X, 'estimate', BK().estimate);
    Object.assign(G, { n: G.n + 1, qid: qid(), q: x.q, phase: 'q', done: {}, res: null });
    X.sec = { a: Number(x.a), subs: {} }; X.saveSec(); X.deadline(G.cfg.secs * 1000); X.commit();
  },
  msg(X, m) {
    const G = X.S.G; if (m.type !== 'answer' || G.phase !== 'q' || m.qid !== G.qid) return;
    const part = X.partOf(m.by), v = numOf(m.text); if (!part || X.sec.subs[part] || !Number.isFinite(v)) return;
    X.sec.subs[part] = { v, name: X.nameOf(m.by) }; G.done = G.done || {}; G.done[part] = X.nameOf(m.by); X.saveSec(); X.commit();
    if (X.parts().every(p => X.sec.subs[p])) X.timer('all', 400, () => this.reveal(X));
  },
  onDeadline(X) { this.reveal(X); },
  reveal(X) {
    const G = X.S.G; if (G.phase !== 'q') return; X.clearTimers();
    const a = X.sec.a, rows = Object.entries(X.sec.subs || {}).map(([part, s]) => ({ part, name: s.name, v: s.v, err: Math.abs(s.v - a) })).sort((p, q) => p.err - q.err);
    const best = rows.length ? rows[0].err : null;
    rows.forEach(r => { if (r.err === best) X.award(r.part, 1); if (r.err === 0) X.award(r.part, 1); });
    G.res = { a, rows }; G.phase = 'rev'; G.deadline = 0; rows.length ? Sound.ok() : Sound.bad(); X.commit();
  },
  cmd(X, t) { if (t === 'reveal') this.reveal(X); if (t === 'next' && X.S.G.phase === 'rev') this.next(X); },
  screen(V) {
    const G = V.G, w = h(`<div class="stage gstage"></div>`);
    w.appendChild(head(V, pill(`السؤال <b class="num">${G.n}</b> من <b class="num">${G.cfg.rounds}</b>`)));
    w.appendChild(h(`<div class="card qbox">${esc(G.q)}</div>`));
    if (G.phase === 'q') w.appendChild(doneChips(V, G.done));
    if (G.phase === 'q' && V.secret && Number.isFinite(V.secret.a)) // جهاز القائد فقط
      w.appendChild(h(`<div class="secret">الإجابة: <b class="num">${fmtNum(V.secret.a)}</b>${Object.values(V.secret.subs || {}).map(s => ` · ${esc(s.name)}: <span class="num">${fmtNum(s.v)}</span>`).join('')}</div>`));
    if (G.res) {
      const a = G.res.a;
      w.appendChild(h(`<div class="answer">الإجابة: <span class="num">${fmtNum(a)}</span></div>`));
      w.appendChild(h(`<table class="res"><tr><th>المشارك</th><th>التقدير</th><th>الفارق</th><th>نسبة الخطأ</th></tr>${arr(G.res.rows).map((r, i) => `<tr><td>${pc(V, r.part)}${V.teams ? ` <small class="note">${esc(r.name)}</small>` : ''}${i === 0 ? ' 🏆' : ''}</td><td class="num">${fmtNum(r.v)}</td><td class="num">${fmtNum(r.err)}</td><td class="num">${a ? (r.err / Math.abs(a) * 100).toFixed(1) + '%' : '—'}</td></tr>`).join('')}</table>`));
    }
    return w;
  },
  mine(V) {
    const G = V.G, w = h(`<div class="mine"></div>`); if (G.phase !== 'q' || !V.myPart) return w;
    const done = (G.done || {})[V.myPart];
    if (done) { w.appendChild(waitNote(mem[G.qid] ? `تقديرك: <b class="num">${esc(mem[G.qid])}</b>` : `قدّر زميلك <b>${esc(done)}</b> عن الفريق`)); return w; }
    w.appendChild(inputBox(V, 'est', 'رقم فقط، مثل 1500', t => { if (!Number.isFinite(numOf(t))) return toast('اكتب رقمًا'); mem[G.qid] = t; V.send('answer', { text: t, qid: G.qid }); }, { num: true }));
    if (V.teams) w.appendChild(h(`<p class="note" style="text-align:center;margin:0">أول تقدير من فريقك يُعتمد — تشاوروا أولًا</p>`));
    return w;
  },
  ctrl(V) { const p = V.G.phase; return p === 'q' ? [['اكشف الآن', '', 'reveal']] : p === 'rev' ? [[V.G.n >= V.G.cfg.rounds ? 'النتيجة' : 'السؤال التالي ←', 'primary big', 'next']] : []; },
};

/* ============ 4) تلميحات متدرجة: مين أنا، مسيرة لاعب ============ */
function cluesGame(def) {
  return {
    ...def, kind: 'clues',
    start(X, cfg) { begin(X, def.id, cfg); this.next(X); },
    next(X) {
      const G = X.S.G; if (G.n >= G.cfg.rounds) return finishGame(X);
      const x = drawFrom(X, def.id, def.pool());
      Object.assign(G, { n: G.n + 1, qid: qid(), q: x.q || def.q, cn: x.clues.length, clues: [x.clues[0]], phase: 'q', tries: [], lock: {}, res: null });
      X.sec = { a: x.a, al: arr(x.al), clues: x.clues }; X.saveSec(); X.deadline(G.cfg.gap * 1000); X.commit();
    },
    more(X) {
      const G = X.S.G, all = arr(X.sec.clues), cl = arr(G.clues);
      if (cl.length >= all.length) return this.reveal(X, '');
      cl.push(all[cl.length]); G.clues = cl; Sound.tick(); X.deadline(G.cfg.gap * 1000); X.commit();
    },
    onDeadline(X) { this.more(X); },
    msg(X, m) {
      const G = X.S.G; if (m.type !== 'answer' || G.phase !== 'q' || m.qid !== G.qid) return;
      const part = X.partOf(m.by), stage = arr(G.clues).length; if (!part || (G.lock || {})[m.by] === stage) return;
      const r = Ar.match(m.text, X.sec.a, X.sec.al), tries = arr(G.tries);
      tries.push({ n: X.nameOf(m.by), t: String(m.text).slice(0, 40), ok: r.ok }); G.tries = tries.slice(-12);
      if (r.ok) return this.reveal(X, part, X.nameOf(m.by));
      G.lock = G.lock || {}; G.lock[m.by] = stage; Sound.bad(); X.commit(); // محاولة واحدة لكل تلميح
    },
    reveal(X, part, name = '') {
      const G = X.S.G; if (G.phase !== 'q') return; X.clearTimers();
      const val = G.cn - arr(G.clues).length + 1;
      if (part) { X.award(part, val); Sound.ok(); } else Sound.bad();
      G.clues = arr(X.sec.clues); G.res = { a: X.sec.a, part: part || '', name, val }; G.phase = 'rev'; G.deadline = 0; X.commit();
    },
    cmd(X, t, d) {
      const G = X.S.G;
      if (t === 'more' && G.phase === 'q') this.more(X);
      if (t === 'reveal' && G.phase === 'q') this.reveal(X, '');
      if (t === 'give' && G.phase === 'q' && d.part) this.reveal(X, d.part, X.leaderOn() ? 'بحكم القائد' : 'بحكم شاشة العرض');
      if (t === 'next' && G.phase === 'rev') this.next(X);
    },
    screen(V) {
      const G = V.G, w = h(`<div class="stage gstage"></div>`), shown = arr(G.clues).length;
      w.appendChild(head(V, pill(`${G.n} من ${G.cfg.rounds}`) + (G.phase === 'q' ? pill(`قيمة الإجابة الآن: <b class="num">${G.cn - shown + 1}</b>`) : '')));
      w.appendChild(h(`<div class="card qbox" style="padding:14px">${esc(G.q)}</div>`));
      w.appendChild(h(`<div class="clues">${Array.from({ length: G.cn }, (_, k) => `<div class="clue ${k < shown ? '' : 'locked'}">${k + 1}. ${k < shown ? esc(arr(G.clues)[k]) : '؟'}</div>`).join('')}</div>`));
      const tr = arr(G.tries); if (tr.length) w.appendChild(h(`<div class="donechips">${tr.map(t => `<span class="dchip ${t.ok ? 'on' : 'no'}">${esc(t.n)}: «${esc(t.t)}» ${t.ok ? '✔' : '✘'}</span>`).join('')}</div>`));
      if (G.res) w.appendChild(h(`<div class="answer">${esc(G.res.a)}</div>`)), G.res.part && w.appendChild(h(`<div class="verdict ok">${pc(V, G.res.part)} ${G.res.name && (V.teams || G.res.name !== V.nameOf(G.res.part)) ? '— ' + esc(G.res.name) : ''} (+${G.res.val})</div>`));
      if (V.control && V.secret && V.secret.a && G.phase === 'q') w.appendChild(h(`<div class="secret">الإجابة: <b>${esc(V.secret.a)}</b></div>`));
      return w;
    },
    mine(V) {
      const G = V.G, w = h(`<div class="mine"></div>`); if (G.phase !== 'q' || !V.myPart) return w;
      if ((G.lock || {})[V.me] === arr(G.clues).length) { w.appendChild(waitNote('✘ ليست هي — انتظر التلميح التالي لمحاولة جديدة')); return w; }
      w.appendChild(waitNote('من يعرفها أولًا يأخذ النقاط المتبقية'));
      w.appendChild(inputBox(V, 'cl', 'تخمينك', t => V.send('answer', { text: t, qid: G.qid })));
      return w;
    },
    ctrl(V) {
      const G = V.G;
      if (G.phase === 'q') return [['اكشف التلميح التالي', '', 'more'], ...V.parts().map(p => [`أعطِ ${esc(p.name)}`, 'team', 'give', { part: p.id }, p.color]), ['إظهار الإجابة', 'ghost', 'reveal']];
      return G.phase === 'rev' ? [[G.n >= G.cfg.rounds ? 'النتيجة' : 'التالي ←', 'primary big', 'next']] : [];
    },
  };
}

/* ============ 5) إجابات الناس ============ */
const family = {
  id: 'family', name: 'إجابات الناس', short: 'اكشفوا الإجابات الست', rules: 'ست إجابات شائعة مخفية. المشارك صاحب الدور يكتب إجاباته من الجوال حتى ثلاثة أخطاء، ثم فرصة سرقة واحدة للتالي. كل إجابة مكشوفة نقطة.',
  fields: () => [{ k: 'turns', label: 'أسئلة لكل مشارك', def: 1, opts: [[1, '1'], [2, '2'], [3, '3']] }],
  start(X, cfg) { begin(X, 'family', cfg, { order: shuffle(X.parts()) }); this.next(X); },
  next(X) {
    const G = X.S.G, order = arr(G.order); if (G.n >= G.cfg.turns * order.length) return finishGame(X);
    const x = drawFrom(X, 'family', BK().family);
    Object.assign(G, { n: G.n + 1, qid: qid(), q: x.q, slots: x.answers.map(() => ''), cur: order[G.n % order.length], strikes: 0, steal: false, phase: 'q', last: null, res: null });
    X.sec = { answers: x.answers }; X.saveSec(); X.commit();
  },
  msg(X, m) {
    const G = X.S.G; if (m.type !== 'answer' || G.phase !== 'q' || m.qid !== G.qid || X.partOf(m.by) !== G.cur) return;
    const ans = arr(X.sec.answers), slots = arr(G.slots);
    const k = ans.findIndex((a, i) => !slots[i] && Ar.match(m.text, a).ok), dup = ans.findIndex((a, i) => slots[i] && Ar.match(m.text, a).ok);
    G.last = { name: X.nameOf(m.by), text: String(m.text).slice(0, 40), ok: k >= 0, dup: k < 0 && dup >= 0 };
    if (k >= 0) return this.hit(X, k);
    if (dup >= 0) return X.commit();
    this.strike(X);
  },
  hit(X, k) {
    const G = X.S.G, slots = arr(G.slots); slots[k] = arr(X.sec.answers)[k]; G.slots = slots; X.award(G.cur, 1); Sound.ok();
    if (G.steal || slots.every(Boolean)) return this.finish(X);
    X.commit();
  },
  strike(X) {
    const G = X.S.G; Sound.bad();
    if (G.steal) return this.finish(X);
    G.strikes++;
    if (G.strikes >= 3) { const o = arr(G.order); if (o.length > 1) { G.steal = true; G.cur = o[(o.indexOf(G.cur) + 1) % o.length]; } else return this.finish(X); }
    X.commit();
  },
  finish(X) { const G = X.S.G; G.phase = 'rev'; G.res = { answers: arr(X.sec.answers) }; X.commit(); },
  cmd(X, t, d) {
    const G = X.S.G;
    if (t === 'strike' && G.phase === 'q') this.strike(X);
    if (t === 'slot' && G.phase === 'q' && !arr(G.slots)[d.k]) { G.last = { name: 'القائد', text: arr(X.sec.answers)[d.k], ok: true }; this.hit(X, d.k); }
    if (t === 'reveal' && G.phase === 'q') this.finish(X);
    if (t === 'next' && G.phase === 'rev') this.next(X);
  },
  screen(V) {
    const G = V.G, w = h(`<div class="stage gstage"></div>`);
    w.appendChild(head(V, pill(`${G.n} من ${G.cfg.turns * arr(G.order).length}`)));
    w.appendChild(h(`<div class="phase ${G.steal ? 'ph-steal' : ''}"><span>${G.phase === 'q' ? (G.steal ? `فرصة سرقة واحدة: ${pc(V, G.cur)}` : `الدور: ${pc(V, G.cur)}`) : 'انتهى السؤال'}</span></div>`));
    w.appendChild(h(`<div class="card qbox">${esc(G.q)}</div>`));
    const ans = G.res ? arr(G.res.answers) : null, slots = arr(G.slots);
    const board = h(`<div class="board">${slots.map((s, k) => `<div class="slot ${s ? 'shown' : ans ? 'missed' : 'hid'}" data-k="${k}"><span>${k + 1}</span><span>${esc(s || (ans ? ans[k] : '؟'))}</span></div>`).join('')}</div>`);
    if (V.control && G.phase === 'q') $$('.slot.hid', board).forEach(s => { s.style.cursor = 'pointer'; s.title = 'منح هذه الإجابة للدور الحالي'; s.onclick = () => V.act('slot', { k: +s.dataset.k }); });
    w.appendChild(board);
    w.appendChild(h(`<div class="strikes">${'✘'.repeat(G.strikes || 0)}</div>`));
    if (G.last) w.appendChild(h(`<div class="verdict ${G.last.ok ? 'ok' : G.last.dup ? 'near' : 'bad'}">${esc(G.last.name)}: «${esc(G.last.text)}» ${G.last.ok ? '✔' : G.last.dup ? '— مكشوفة من قبل' : '✘'}</div>`));
    if (V.control && V.secret && G.phase === 'q') w.appendChild(h(`<div class="secret"><small>${arr(V.secret.answers).map((a, k) => `${k + 1}) ${esc(a)}`).join(' · ')}</small></div>`));
    return w;
  },
  mine(V) {
    const G = V.G, w = h(`<div class="mine"></div>`); if (G.phase !== 'q') return w;
    if (V.myPart !== G.cur) { w.appendChild(waitNote(`الدور على ${pc(V, G.cur)}`)); return w; }
    w.appendChild(waitNote(G.steal ? 'فرصة سرقة: إجابة واحدة فقط!' : `دوركم! ${3 - (G.strikes || 0)} أخطاء متبقية`));
    w.appendChild(inputBox(V, 'fam', 'إجابة شائعة…', t => V.send('answer', { text: t, qid: G.qid })));
    return w;
  },
  ctrl(V) { const G = V.G; return G.phase === 'q' ? [['خطأ ✘', 'bad', 'strike'], ['كشف الكل', 'ghost', 'reveal']] : G.phase === 'rev' ? [['التالي ←', 'primary big', 'next']] : []; },
  note: 'القائد أو شاشة العرض: اضغط خانة مخفية لمنحها للدور الحالي عند إجابة شفهية.',
};

/* ============ 6) مين الجاسوس ============ */
const spy = {
  id: 'spy', name: 'مين الجاسوس؟', short: 'سؤال مختلف لشخص واحد', min: 3,
  rules: 'كل لاعب يرى سؤاله سرًا في جواله، لكن واحدًا يرى سؤالًا مختلفًا ولا يعرف ذلك. أجيبوا بصوت عالٍ وناقشوا، ثم صوّتوا من الجوال. من يكشف الجاسوس +1، وإن نجا الجاسوس +2.',
  fields: () => [Fd.secs(120, [60, 120, 180], 'وقت النقاش')],
  start(X, cfg) { begin(X, 'spy', cfg); this.next(X); },
  next(X) {
    const G = X.S.G, ppl = X.eligible(); if (ppl.length < 3) { G.phase = 'need'; return X.commit(); }
    const x = drawFrom(X, 'spy', BK().spy), sp = ppl[rand(ppl.length)];
    Object.assign(G, { n: G.n + 1, qid: qid(), phase: 'look', ppl, voted: {}, res: null, deadline: 0 });
    X.sec = { spy: sp, q: x.q, other: x.other, votes: {} }; X.saveSec();
    X.clearPriv(); ppl.forEach(u => X.priv(u, { q: u === sp ? x.other : x.q, qid: G.qid }));
    X.commit();
  },
  msg(X, m) {
    const G = X.S.G; if (m.type !== 'vote' || G.phase !== 'vote' || !arr(G.ppl).includes(m.by) || !arr(G.ppl).includes(m.t) || m.t === m.by) return;
    if (X.sec.votes[m.by]) return;
    X.sec.votes[m.by] = m.t; G.voted = G.voted || {}; G.voted[m.by] = true; X.saveSec(); X.commit();
    if (arr(G.ppl).every(u => X.sec.votes[u] || !X.players()[u])) X.timer('all', 400, () => this.reveal(X));
  },
  onDeadline(X) { const G = X.S.G; if (G.phase === 'talk') { G.phase = 'vote'; G.deadline = 0; X.commit(); } },
  reveal(X) {
    const G = X.S.G; if (G.phase !== 'vote') return; X.clearTimers();
    const v = X.sec.votes || {}, tally = {}; Object.values(v).forEach(t => tally[t] = (tally[t] || 0) + 1);
    const max = Math.max(0, ...Object.values(tally)), top = Object.keys(tally).filter(u => tally[u] === max);
    const caught = max > 0 && top.length === 1 && top[0] === X.sec.spy;
    Object.entries(v).forEach(([u, t]) => { if (t === X.sec.spy && u !== X.sec.spy) { const p = X.partOf(u); if (p) X.award(p, 1); } });
    if (!caught) { const p = X.partOf(X.sec.spy); if (p) X.award(p, 2); }
    G.res = { spy: X.sec.spy, spyName: X.nameOf(X.sec.spy), q: X.sec.q, other: X.sec.other, caught, tally: arr(G.ppl).map(u => ({ n: X.nameOf(u), c: tally[u] || 0, spy: u === X.sec.spy })).sort((a, b) => b.c - a.c) };
    G.phase = 'rev'; X.clearPriv(); Sound.boom(); X.commit();
  },
  cmd(X, t) {
    const G = X.S.G;
    if (t === 'talk' && G.phase === 'look') { G.phase = 'talk'; X.deadline(G.cfg.secs * 1000); X.commit(); }
    if (t === 'vote' && ['look', 'talk'].includes(G.phase)) { X.clearTimers(); G.phase = 'vote'; G.deadline = 0; X.commit(); }
    if (t === 'reveal' && G.phase === 'vote') this.reveal(X);
    if (t === 'next' && ['rev', 'need'].includes(G.phase)) this.next(X);
  },
  screen(V) {
    const G = V.G, w = h(`<div class="stage gstage" style="text-align:center"></div>`);
    w.appendChild(head(V, pill(`الجولة <b class="num">${G.n}</b>`)));
    const T = { need: 'نحتاج 3 لاعبين على الأقل (غير القائد)', look: 'كل لاعب يقرأ سؤاله سرًا في جواله، ثم يجيب بصوت عالٍ', talk: 'ناقشوا: من إجابته غريبة؟', vote: 'صوّتوا من جوالاتكم: من الجاسوس؟' };
    if (T[G.phase]) w.appendChild(h(`<div class="phase"><span>${T[G.phase]}</span></div>`));
    if (G.phase === 'vote') w.appendChild(h(`<div class="donechips">${arr(G.ppl).map(u => `<span class="dchip ${(G.voted || {})[u] ? 'on' : ''}">${esc(V.nameOf(u))} ${(G.voted || {})[u] ? '✓' : '…'}</span>`).join('')}</div>`));
    if (G.res) {
      const R = G.res;
      w.appendChild(h(`<div class="card"><h1>🕵️ الجاسوس: <span style="color:var(--gold)">${esc(R.spyName)}</span></h1><p class="lead">${R.caught ? 'انكشف! كل من صوّت عليه +1' : 'نجا الجاسوس! +2 له'}</p>
        <p>السؤال: «${esc(R.q)}»<br>سؤال الجاسوس: «${esc(R.other)}»</p>
        <div class="donechips">${arr(R.tally).map(t => `<span class="dchip ${t.spy ? 'on' : ''}">${esc(t.n)}: <b class="num">${t.c}</b></span>`).join('')}</div></div>`));
    }
    if (V.control && V.secret && V.secret.spy && !G.res) w.appendChild(h(`<div class="secret"><small>للقائد فقط — الجاسوس: <b>${esc(V.nameOf(V.secret.spy))}</b> · سؤاله: ${esc(V.secret.other)}</small></div>`));
    return w;
  },
  mine(V) {
    const G = V.G, w = h(`<div class="mine"></div>`);
    if (['look', 'talk'].includes(G.phase) && V.priv && V.priv.qid === G.qid) {
      const rv = h(`<div class="reveal" tabindex="0">اضغط مطوّلًا لرؤية سؤالك<br><small class="note">لا تُره لأحد</small></div>`);
      const on = e => { e.preventDefault(); rv.classList.add('on'); rv.textContent = V.priv.q; }, off = () => { rv.classList.remove('on'); rv.innerHTML = 'اضغط مطوّلًا لرؤية سؤالك<br><small class="note">لا تُره لأحد</small>'; };
      rv.addEventListener('pointerdown', on); rv.addEventListener('pointerup', off); rv.addEventListener('pointerleave', off); rv.addEventListener('contextmenu', e => e.preventDefault());
      w.appendChild(rv);
    }
    if (G.phase === 'vote' && arr(G.ppl).includes(V.me)) {
      if ((G.voted || {})[V.me]) { w.appendChild(waitNote(`صوّتَّ على <b>${esc(V.nameOf(mem[G.qid] || ''))}</b> ✓`)); return w; }
      w.appendChild(waitNote('من الجاسوس؟'));
      const box = h(`<div class="options mineopts">${arr(G.ppl).filter(u => u !== V.me).map(u => `<button class="opt" data-u="${esc(u)}">${esc(V.nameOf(u))}</button>`).join('')}</div>`);
      $$('button', box).forEach(b => b.onclick = () => { mem[G.qid] = b.dataset.u; V.send('vote', { t: b.dataset.u }); V.redraw(); });
      w.appendChild(box);
    }
    return w;
  },
  ctrl(V) { const p = V.G.phase; return p === 'look' ? [['ابدأ النقاش ⏱', 'primary', 'talk'], ['إلى التصويت', '', 'vote']] : p === 'talk' ? [['إلى التصويت الآن', '', 'vote']] : p === 'vote' ? [['اكشف الجاسوس', 'primary', 'reveal']] : ['rev', 'need'].includes(p) ? [['جولة جديدة', 'primary big', 'next']] : []; },
};

/* ============ 7) بدون كلام ============ */
const charades = {
  id: 'charades', name: 'بدون كلام', short: 'مثّلها بصمت',
  rules: 'الكلمة تظهر في جوال الممثل فقط. يمثّلها بلا كلام، ويضغط ✔ عند كل كلمة صحيحة أو «تخطٍّ». كل كلمة صحيحة نقطة لفريقه (أو له في اللعب الفردي).',
  fields: () => [Fd.secs(60, [45, 60, 90], 'مدة الدور')],
  start(X, cfg) { begin(X, 'charades', cfg, { order: shuffle(X.parts()), ti: -1, ptr: {} }); this.next(X); },
  next(X) {
    const G = X.S.G, order = arr(G.order); G.ti++;
    if (G.ti >= order.length) return finishGame(X);
    const part = order[G.ti], mem_ = X.members(part); if (!mem_.length) return this.next(X);
    const ptr = G.ptr || {}, i = (ptr[part] || 0) % mem_.length; ptr[part] = i + 1; G.ptr = ptr;
    Object.assign(G, { n: G.ti + 1, qid: qid(), part, actor: mem_[i], phase: 'intro', cnt: 0, skip: 0, log: null, deadline: 0 });
    X.sec = { log: [] }; X.saveSec(); X.clearPriv(); X.commit();
  },
  word(X) { const G = X.S.G, wd = drawFrom(X, 'charades', BK().charades); X.sec.word = wd; X.saveSec(); X.priv(G.actor, { word: wd, qid: G.qid }); },
  go(X) { const G = X.S.G; if (G.phase !== 'intro') return; G.phase = 'play'; this.word(X); X.deadline(G.cfg.secs * 1000); Sound.go(); X.commit(); },
  msg(X, m) {
    const G = X.S.G; if (m.by !== G.actor) return;
    if (m.type === 'cstart') return this.go(X);
    if (m.type === 'cw' && G.phase === 'play') {
      X.sec.log = arr(X.sec.log); X.sec.log.push((m.ok ? '✔ ' : '↷ ') + X.sec.word);
      if (m.ok) { G.cnt++; X.award(G.part, 1); Sound.ok(); } else { G.skip++; Sound.tick(); }
      this.word(X); X.commit();
    }
  },
  onDeadline(X) { const G = X.S.G; if (G.phase !== 'play') return; G.phase = 'sum'; G.deadline = 0; G.log = arr(X.sec.log); X.clearPriv(); Sound.boom(); X.commit(); },
  cmd(X, t) { const G = X.S.G; if (t === 'cstart') this.go(X); if (t === 'endturn') this.onDeadline(X); if (t === 'next' && G.phase === 'sum') this.next(X); },
  screen(V) {
    const G = V.G, w = h(`<div class="stage gstage" style="text-align:center"></div>`);
    w.appendChild(head(V, pill(`الدور ${G.n} من ${arr(G.order).length}`)));
    w.appendChild(h(`<div class="phase"><span>${V.teams ? `${pc(V, G.part)} — ` : ''}الممثل: <b>${esc(V.nameOf(G.actor))}</b></span></div>`));
    if (G.phase === 'intro') w.appendChild(h(`<p class="lead">${V.teams ? 'زملاؤه يخمّنون بصوت عالٍ.' : 'البقية يخمّنون بصوت عالٍ.'} يبدأ الدور عندما يضغط الممثل «ابدأ» في جواله.</p>`));
    if (G.phase !== 'intro') w.appendChild(h(`<div class="bigcount"><span class="num">${G.cnt}</span><small>صحيحة · ${G.skip} تخطٍّ</small></div>`));
    if (G.phase === 'play' && V.secret && V.secret.word) w.appendChild(h(`<div class="secret">للقائد فقط — الكلمة: <b>${esc(V.secret.word)}</b></div>`));
    if (G.log) w.appendChild(h(`<p class="note">${arr(G.log).map(esc).join(' · ')}</p>`));
    return w;
  },
  mine(V) {
    const G = V.G, w = h(`<div class="mine"></div>`);
    if (V.me !== G.actor) { if (G.phase === 'play') w.appendChild(waitNote(V.teams ? (V.myPart === G.part ? 'خمّنوا بصوت عالٍ! 🗣' : `الممثل الآن: ${esc(V.nameOf(G.actor))}`) : `خمّن بصوت عالٍ! 🗣 الممثل: ${esc(V.nameOf(G.actor))}`)); return w; }
    if (G.phase === 'intro') { const b = h(`<button class="bigbuzz go">ابدأ</button>`); b.onclick = () => V.send('cstart'); w.appendChild(waitNote('أنت الممثل! الكلمة ستظهر هنا فقط')); w.appendChild(b); }
    if (G.phase === 'play' && V.priv && V.priv.qid === G.qid) {
      w.appendChild(h(`<div class="card qbox charword">${esc(V.priv.word)}</div>`));
      const r = h(`<div class="row center"><button class="btn ok big" data-ok>صحيح ✔</button><button class="btn big" data-skip>تخطٍّ</button></div>`);
      $('[data-ok]', r).onclick = () => V.send('cw', { ok: true }); $('[data-skip]', r).onclick = () => V.send('cw', { ok: false });
      w.appendChild(r);
    }
    return w;
  },
  ctrl(V) { const p = V.G.phase; return p === 'intro' ? [['ابدأ عن الممثل', '', 'cstart']] : p === 'play' ? [['إنهاء الدور', 'ghost', 'endturn']] : p === 'sum' ? [[V.G.n >= arr(V.G.order).length ? 'النتيجة' : 'الدور التالي ←', 'primary big', 'next']] : []; },
};

/* ============ 8) القنبلة ============ */
const bomb = {
  id: 'bomb', name: 'القنبلة', short: 'مرّر قبل أن تنفجر', min: 2,
  rules: 'تصنيف واحد، والقنبلة تنتقل بين الجوالات. من تكون عنده يقول كلمة من التصنيف ثم يضغط «مرّر». المؤقت مخفي! من تنفجر عنده يخسر، وتأخذ البقية نقطة.',
  fields: () => [{ k: 'min', label: 'أقل مدة', def: 20, opts: [[10, '10 ث'], [20, '20 ث'], [30, '30 ث']] }, { k: 'max', label: 'أطول مدة', def: 50, opts: [[40, '40 ث'], [50, '50 ث'], [70, '70 ث']] }],
  start(X, cfg) { begin(X, 'bomb', cfg); this.ready(X); },
  ready(X) { const G = X.S.G; Object.assign(G, { qid: qid(), cat: drawFrom(X, 'bomb', BK().categories), phase: 'ready', holder: '', passes: 0, res: null }); X.sec = {}; X.saveSec(); X.commit(); },
  order(X) { // تناوب بين الفرق: لاعب من كل فريق بالدور
    const by = {}; X.eligible().forEach(u => (by[X.partOf(u)] = by[X.partOf(u)] || []).push(u));
    const lists = Object.values(by), out = []; for (let i = 0; out.length < X.eligible().length; i++) lists.forEach(l => l[i] && out.push(l[i])); return out;
  },
  light(X) {
    const G = X.S.G; if (G.phase !== 'ready') return; const o = this.order(X); if (o.length < 2) return;
    const cfg = G.cfg, lo = Math.min(cfg.min, cfg.max - 5), fuse = (lo + Math.random() * (cfg.max - lo)) * 1000;
    G.n++; G.phase = 'live'; G.holder = o[rand(o.length)]; X.sec = { fuseAt: X.now() + fuse }; X.saveSec();
    X.timer('fuse', fuse, () => this.boom(X)); X.commit();
  },
  resume(X) { const G = X.S.G; if (G.phase === 'live' && X.sec.fuseAt) X.timer('fuse', Math.max(0, X.sec.fuseAt - X.now()), () => this.boom(X)); },
  msg(X, m) {
    const G = X.S.G; if (m.type !== 'pass' || G.phase !== 'live' || m.by !== G.holder) return;
    const o = this.order(X), i = o.indexOf(m.by); G.holder = o[(i + 1) % o.length]; G.passes++; X.commit();
  },
  boom(X) {
    const G = X.S.G; if (G.phase !== 'live') return; X.clearTimers();
    const lose = X.partOf(G.holder); X.parts().forEach(p => p !== lose && X.award(p, 1));
    G.phase = 'boom'; G.res = { loser: G.holder, name: X.nameOf(G.holder), part: lose || '' }; Sound.boom(); X.commit();
  },
  cmd(X, t) {
    const G = X.S.G;
    if (t === 'light') this.light(X);
    if (t === 'other' && G.phase === 'ready') this.ready(X);
    if (t === 'pass' && G.phase === 'live') this.msg(X, { type: 'pass', by: G.holder });
    if (t === 'next' && G.phase === 'boom') this.ready(X);
    if (t === 'done') finishGame(X);
  },
  screen(V) {
    const G = V.G, w = h(`<div class="stage gstage" style="text-align:center"></div>`);
    w.appendChild(head(V, G.n ? pill(`الجولة <b class="num">${G.n}</b>`) : ''));
    w.appendChild(h(`<div class="card qbox"><span class="meta">التصنيف</span>${esc(G.cat || '')}</div>`));
    w.appendChild(h(`<div class="bomb ${G.phase === 'live' ? 'tick' : G.phase === 'boom' ? 'boom' : ''}">${G.phase === 'boom' ? ICON_BOOM : ICONS.bomb}</div>`));
    if (G.phase === 'live') w.appendChild(h(`<div class="phase ph-answer"><span>القنبلة مع: <b>${esc(V.nameOf(G.holder))}</b> ${V.teams ? `(${pc(V, V.partOf(G.holder))})` : ''} · تمريرات: <b class="num">${G.passes}</b></span></div>`));
    if (G.res) w.appendChild(h(`<h2>💥 انفجرت عند ${esc(G.res.name)}! ${V.teams ? 'بقية الفرق' : 'البقية'} +1</h2>`));
    if (G.phase === 'ready') w.appendChild(h(`<p class="lead">قل كلمة من التصنيف ثم اضغط «مرّر» في جوالك. ممنوع التكرار — والحكم للجميع!</p>`));
    return w;
  },
  mine(V) {
    const G = V.G, w = h(`<div class="mine"></div>`);
    if (G.phase === 'live' && G.holder === V.me) {
      const b = h(`<button class="bigbuzz live">💣 قلت كلمة — مرّر</button>`);
      b.addEventListener('pointerdown', e => { e.preventDefault(); b.disabled = true; V.send('pass'); navigator.vibrate?.(30); });
      w.appendChild(waitNote(`التصنيف: <b>${esc(G.cat)}</b>`)); w.appendChild(b);
      if (mem.bombTick !== G.qid + G.passes) { mem.bombTick = G.qid + G.passes; navigator.vibrate?.([80, 60, 80]); }
    } else if (G.phase === 'live') w.appendChild(waitNote(`القنبلة مع <b>${esc(V.nameOf(G.holder))}</b>`));
    return w;
  },
  ctrl(V) { const p = V.G.phase; return p === 'ready' ? [['أشعل الفتيل 🔥', 'primary big', 'light'], ['تصنيف آخر', '', 'other'], ['إنهاء اللعبة والنتيجة', 'ghost', 'done']] : p === 'live' ? [['مرّر عنه', 'ghost', 'pass']] : p === 'boom' ? [['جولة جديدة', 'primary big', 'next'], ['إنهاء اللعبة والنتيجة', 'ghost', 'done']] : []; },
};

/* ============ 9) تحدي الوقت ============ */
const time = {
  id: 'time', name: 'تحدي الوقت', short: 'أوقف عند الثانية المطلوبة، وقدّر المدد', min: 1,
  rules: 'الجميع يلعب في الوقت نفسه من جواله، والزمن يُقاس داخل الجوال بدقة الملّي ثانية. الأقرب يأخذ نقطة، ومن يصيب بفارق 20 ملّي ثانية أو أقل نقطة إضافية. في الفرق يُحسب متوسط فارق أعضاء الفريق.',
  fields: () => [
    { k: 'mode', label: 'نوع التحدي', def: 'stop', opts: [['stop', 'أوقف عند الهدف'], ['feel', 'إحساس الوقت']] },
    { k: 'vis', label: 'رؤية المؤقت', def: 'fade', opts: [['show', 'ظاهر'], ['fade', 'يختفي بعد 3 ث'], ['blind', 'مخفي']] },
    Fd.rounds(3, [1, 3, 5], 'عدد الجولات')],
  start(X, cfg) { begin(X, 'time', cfg); this.next(X); },
  next(X) {
    const G = X.S.G, cfg = G.cfg; if (G.n >= cfg.rounds) return finishGame(X);
    Object.assign(G, { n: G.n + 1, qid: qid(), done: {}, res: null });
    X.sec = { subs: {} };
    if (cfg.mode === 'stop') { G.target = 5000 + rand(10001); G.phase = 'play'; X.deadline(60000); }
    else { G.goAt = X.now() + 3500; G.dur = 1500 + rand(7501); G.phase = 'watch'; X.deadline(3500 + G.dur + 30000); }
    X.saveSec(); X.commit();
  },
  msg(X, m) {
    const G = X.S.G; if (m.type !== 'tm' || m.qid !== G.qid || !['play', 'watch'].includes(G.phase) || !X.partOf(m.by) || X.sec.subs[m.by]) return;
    const v = Number(m.v); if (!Number.isFinite(v) || v < 0 || v > 600000) return;
    X.sec.subs[m.by] = v; G.done = G.done || {}; G.done[m.by] = X.nameOf(m.by); X.saveSec(); X.commit();
    if (X.eligible().every(u => X.sec.subs[u] != null)) X.timer('all', 300, () => this.reveal(X));
  },
  onDeadline(X) { this.reveal(X); },
  reveal(X) {
    const G = X.S.G; if (!['play', 'watch'].includes(G.phase)) return; X.clearTimers();
    const goal = G.cfg.mode === 'stop' ? G.target : G.dur;
    const rows = Object.entries(X.sec.subs || {}).map(([u, v]) => ({ u, name: X.nameOf(u), part: X.partOf(u) || '', v, err: v - goal })).sort((a, b) => Math.abs(a.err) - Math.abs(b.err));
    const byPart = {}; rows.forEach(r => (byPart[r.part] = byPart[r.part] || []).push(Math.abs(r.err)));
    const pErr = Object.entries(byPart).map(([p, e]) => ({ p, e: e.reduce((a, b) => a + b, 0) / e.length }));
    const best = pErr.length ? Math.min(...pErr.map(x => x.e)) : null;
    pErr.forEach(x => { if (x.e === best) X.award(x.p, 1); });
    const sharp = new Set(rows.filter(r => Math.abs(r.err) <= 20).map(r => r.part)); sharp.forEach(p => X.award(p, 1));
    G.res = { goal, rows, pErr: pErr.sort((a, b) => a.e - b.e) }; G.phase = 'rev'; G.deadline = 0; Sound.ok(); X.commit();
  },
  cmd(X, t) { if (t === 'reveal') this.reveal(X); if (t === 'next' && X.S.G.phase === 'rev') this.next(X); },
  screen(V) {
    const G = V.G, w = h(`<div class="stage gstage" style="text-align:center"></div>`);
    w.appendChild(head(V, pill(`الجولة <b class="num">${G.n}</b> من <b class="num">${G.cfg.rounds}</b>`)));
    if (G.phase === 'play') w.appendChild(h(`<div class="target">الهدف: <b class="num">${fmtS(G.target)}</b> ثانية — كل لاعب يبدأ ويوقف من جواله</div>`));
    if (G.phase === 'watch') w.appendChild(lampEl(V, G));
    if (['play', 'watch'].includes(G.phase)) w.appendChild(h(`<div class="donechips">${Object.values(G.done || {}).map(n => `<span class="dchip on">${esc(n)} ✓</span>`).join('') || '<span class="note">بانتظار النتائج…</span>'}</div>`));
    if (G.res) {
      const R = G.res, stop = G.cfg.mode === 'stop';
      w.appendChild(h(`<h2>${stop ? 'الهدف' : 'المدة الحقيقية'}: <span class="num" style="color:var(--gold)">${fmtS(R.goal)}</span> ث</h2>`));
      w.appendChild(h(`<table class="res"><tr><th>#</th><th>اللاعب</th><th>${stop ? 'الزمن' : 'التقدير'}</th><th>الفارق</th></tr>${arr(R.rows).map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.name)}${V.teams ? ` <small>${pc(V, r.part)}</small>` : ''}</td><td class="num">${fmtS(r.v)}</td><td class="num">${fmtD(r.err)}${Math.abs(r.err) <= 20 ? ' 🎯' : ''}</td></tr>`).join('')}</table>`));
      if (V.teams && arr(R.pErr).length) w.appendChild(h(`<p class="note">متوسط الفارق: ${arr(R.pErr).map(x => `${pc(V, x.p)} <span class="num">${Math.round(x.e)} ms</span>`).join(' · ')}</p>`));
    }
    return w;
  },
  mine(V) {
    const G = V.G, w = h(`<div class="mine"></div>`); if (!V.myPart) return w;
    const sent = (G.done || {})[V.me], M = mem[G.qid] = mem[G.qid] || {};
    if (G.phase === 'play') {
      if (sent || M.el != null) { w.appendChild(h(`<div class="bigclock num">${fmtS(M.el || 0)}</div>`)); w.appendChild(waitNote(`${fmtD((M.el || 0) - G.target)} عن الهدف ✓`)); return w; }
      w.appendChild(h(`<div class="target">الهدف: <b class="num">${fmtS(G.target)}</b> ث</div>`));
      const clock = h(`<div class="bigclock num">0.000</div>`), pad = h(`<button class="pad ${M.t0 ? 'run' : 'ready'}">${M.t0 ? 'اضغط للإيقاف' : 'اضغط للبدء'}</button>`);
      const tickC = () => { if (!M.t0 || M.el != null || !clock.isConnected) return; const el = performance.now() - M.t0, hide = G.cfg.vis === 'blind' || (G.cfg.vis === 'fade' && el > 3000); clock.classList.toggle('blind', hide); clock.textContent = hide ? '?.???' : fmtS(el); requestAnimationFrame(tickC); };
      pad.addEventListener('pointerdown', e => {
        e.preventDefault();
        if (!M.t0) { M.t0 = e.timeStamp; Sound.ready(); pad.className = 'pad run'; pad.textContent = 'اضغط للإيقاف'; requestAnimationFrame(tickC); return; }
        if (M.el != null) return; M.el = e.timeStamp - M.t0; V.send('tm', { v: Math.round(M.el * 10) / 10, qid: G.qid }); Sound.go(); V.redraw();
      });
      w.appendChild(clock); w.appendChild(pad); if (M.t0) requestAnimationFrame(tickC);
    }
    if (G.phase === 'watch') {
      const over = V.now() >= G.goAt + G.dur;
      if (!over) return w; // المصباح على الشاشة أعلاه
      if (sent) { w.appendChild(waitNote(`تقديرك: <b class="num">${esc(M.v || '')}</b> ث ✓`)); return w; }
      w.appendChild(waitNote('كم ثانية أضاء المصباح؟'));
      w.appendChild(inputBox(V, 'feel', 'مثال 4.5', t => { const v = numOf(t); if (!Number.isFinite(v)) return toast('اكتب رقمًا'); M.v = t; V.send('tm', { v: Math.round(v * 1000), qid: G.qid }); }, { num: true }));
    }
    return w;
  },
  ctrl(V) { const p = V.G.phase; return ['play', 'watch'].includes(p) ? [['اكشف النتائج', '', 'reveal']] : p === 'rev' ? [[V.G.n >= V.G.cfg.rounds ? 'النتيجة' : 'الجولة التالية ←', 'primary big', 'next']] : []; },
};
/** مصباح «إحساس الوقت»: يضيء في كل الأجهزة معًا بالساعة المزامنة، ويُعاد رسمه عند تغيّر حالته */
function lampEl(V, G) {
  const now = V.now(), on = now >= G.goAt && now < G.goAt + G.dur, pre = now < G.goAt;
  const el = h(`<div class="stage" style="align-items:center"><div class="target">${pre ? 'راقبوا المصباح… ' + Math.ceil((G.goAt - now) / 1000) : on ? '' : 'كم ثانية أضاء؟'}</div><div class="lamp ${on ? 'on' : ''}"></div></div>`);
  const key = G.qid + (pre ? 'p' + Math.ceil((G.goAt - now) / 1000) : on ? 'on' : 'off');
  if (mem.lampKey !== key) { if (on && !String(mem.lampKey).endsWith('on')) Sound.ready(); if (!pre && !on && String(mem.lampKey).endsWith('on')) Sound.ready(); mem.lampKey = key; }
  const next = pre ? G.goAt - now - (Math.ceil((G.goAt - now) / 1000) - 1) * 1000 : on ? G.goAt + G.dur - now : 0;
  if (next > 0) { clearTimeout(mem.lampT); mem.lampT = setTimeout(() => V.redraw(), next + 5); }
  return el;
}

/* ============ 10) خلك مختلف ============ */
const S_ = s => s.split('،').map(x => x.trim());
const UNIQUE = [
  ['مدينة سعودية', 'الرياض، جدة، مكة المكرمة، المدينة المنورة، الدمام، أبها، تبوك، الطائف، حائل، بريدة، جازان، نجران، الخبر، الأحساء، الظهران، القطيف، الجبيل، ينبع، خميس مشيط، الباحة، عرعر، سكاكا، الخرج، عنيزة، الرس، المجمعة، الزلفي، رابغ، القنفذة، بيشة، حفر الباطن، العلا، أملج، الوجه، القريات، شرورة'],
  ['دولة عربية', 'مصر، السعودية، الإمارات، الكويت، قطر، البحرين، عُمان، الأردن، المغرب، تونس، الجزائر، العراق، لبنان، اليمن، سوريا، فلسطين، ليبيا، السودان، موريتانيا، الصومال، جيبوتي، جزر القمر'],
  ['مدينة عالمية', 'باريس، لندن، نيويورك، دبي، طوكيو، إسطنبول، القاهرة، روما، مدريد، بانكوك، كوالالمبور، موسكو'],
  ['فاكهة', 'تفاح، موز، برتقال، عنب، مانجو، فراولة، رمان، بطيخ، أناناس، كيوي، خوخ، تين، مشمش، كمثرى، جوافة، توت، كرز، شمام، ليمون، يوسفي، أفوكادو، تمر، جريب فروت'],
  ['خضار', 'طماطم، خيار، جزر، بطاطس، بصل، كوسة، باذنجان، فلفل، خس، بامية، ملفوف، بروكلي، ثوم، فجل، شمندر، سبانخ، قرنبيط، ذرة، بازلاء، فاصوليا، ملوخية، كرفس، بقدونس، نعناع'],
  ['حيوان يعيش في الصحراء', 'جمل، ضب، ذئب، ثعلب، غزال، عقرب، أفعى، قنفذ، يربوع، صقر، حبارى، ورل'],
  ['حيوان في المزرعة', 'بقرة، خروف، ماعز، دجاجة، حصان، حمار، بطة، أرنب، ديك رومي، حمامة، قطة، كلب'],
  ['طير', 'صقر، حمامة، عصفور، نسر، بومة، غراب، ببغاء، نعامة، بطريق، طاووس، هدهد، بلبل'],
  ['شيء في البحر', 'سمك، قرش، حوت، دلفين، أخطبوط، سلحفاة، مرجان، قنديل البحر، سرطان البحر، نجمة البحر، لؤلؤ، محار'],
  ['طبق شعبي', 'كبسة، مندي، جريش، مرقوق، قرصان، مطازيز، معصوب، سليق، هريس، مضبي، حنيني، عريكة'],
  ['حلى', 'كنافة، بسبوسة، لقيمات، قطايف، أم علي، معمول، بقلاوة، كريم كراميل، تشيز كيك، دونات، آيس كريم، كيك'],
  ['مشروب', 'قهوة عربية، شاي، كرك، حليب، لبن، عصير برتقال، ليمون بالنعناع، سحلب، زنجبيل، كاكاو، قهوة تركية، ماء'],
  ['نوع تمر', 'سكري، خلاص، عجوة، مجدول، صقعي، برحي، رزيز، خضري، صفاوي، روثانة، نبتة علي، شيشي'],
  ['مطعم وجبات سريعة', 'ماكدونالدز، البيك، كنتاكي، هرفي، برجر كنج، كودو، صب واي، بيتزا هت، دومينوز، شاورمر، ماما نورة، الطازج'],
  ['بهار', 'كمون، كركم، فلفل أسود، هيل، قرفة، زنجبيل، قرنفل، زعفران، كزبرة، بابريكا، ملح، لومي'],
  ['لون', 'أحمر، أزرق، أخضر، أصفر، أسود، أبيض، بنفسجي، برتقالي، وردي، رمادي، بني، ذهبي، فضي، كحلي، سماوي، تركوازي، زيتي، عنابي، بيج، فوشي، ليلكي، خمري'],
  ['شيء لونه أخضر', 'عشب، خيار، ضفدع، ورق الشجر، تفاح أخضر، بقدونس، زيتون، فلفل أخضر، علم السعودية، كيوي، بازلاء، صبار'],
  ['شيء لونه أصفر', 'موز، ليمون، شمس، ذرة، صفار البيض، جبن، عباد الشمس، كناري، أناناس، كركم، عسل، مانجو'],
  ['مهنة', 'طبيب، مهندس، معلم، طيار، شرطي، محامي، نجار، طباخ، ممرض، مزارع، صيدلي، رسام'],
  ['رياضة', 'كرة القدم، كرة السلة، الكرة الطائرة، التنس، السباحة، الجري، الملاكمة، الكاراتيه، الغولف، ركوب الخيل، البولينغ، تنس الطاولة'],
  ['نادٍ سعودي', 'الهلال، النصر، الاتحاد، الأهلي، الشباب، الاتفاق، التعاون، الفتح، الرائد، الفيحاء، الخليج، ضمك، القادسية، الوحدة، الحزم، الرياض، العروبة، الأخدود، الطائي، الفيصلي، الباطن، النهضة'],
  ['نادٍ عالمي', 'ريال مدريد، برشلونة، مانشستر يونايتد، ليفربول، بايرن ميونخ، يوفنتوس، ميلان، باريس سان جيرمان، تشيلسي، أرسنال، مانشستر سيتي، إنتر ميلان'],
  ['لاعب كرة قدم مشهور', 'ميسي، رونالدو، نيمار، مبابي، محمد صلاح، بنزيما، هالاند، مودريتش، زيدان، رونالدينيو، سالم الدوسري، ماجد عبدالله'],
  ['ماركة سيارات', 'تويوتا، هيونداي، نيسان، فورد، شفروليه، مرسيدس، بي إم دبليو، لكزس، كيا، هوندا، جي إم سي، بورشه'],
  ['وسيلة نقل', 'سيارة، طائرة، قطار، باص، سفينة، دراجة، دباب، مترو، تاكسي، هليكوبتر، قارب، جمل'],
  ['شيء له عجلات', 'سيارة، دراجة، عربة تسوق، كرسي متحرك، قطار، شنطة سفر، طائرة، عربة أطفال، باص، سكوتر، لوح تزلج، كرسي مكتب'],
  ['اسم ولد', 'محمد، أحمد، عبدالله، خالد، فهد، سعود، فيصل، عمر، سلطان، ناصر، تركي، يوسف، علي، إبراهيم، عبدالرحمن، عبدالعزيز، بندر، نواف، ماجد، سعد، حمد، مشعل، بدر، ياسر، طلال، زياد، راكان، مساعد'],
  ['اسم بنت', 'نورة، سارة، فاطمة، مريم، ريم، لمى، هيا، العنود، جود، شهد، دانة، رهف، عائشة، خديجة، أمل، هند، غادة، لطيفة، منيرة، الجوهرة، شوق، روان، لين، رغد، ريما، وعد، أسماء، حصة'],
  ['شيء في المطبخ', 'ملعقة، سكين، قدر، ثلاجة، فرن، صحن، كوب، مقلاة، خلاط، شوكة، غلاية، ميكروويف'],
  ['شيء في غرفة النوم', 'سرير، مخدة، بطانية، دولاب، مرآة، مكيف، سجادة، أباجورة، ستارة، منبه، شماعة، تسريحة'],
  ['شيء في المدرسة', 'سبورة، كتاب، قلم، دفتر، مسطرة، ممحاة، شنطة، طاولة، جرس، مقلمة، طباشير، فصل'],
  ['شيء في المسجد', 'سجاد، مصحف، منبر، محراب، مئذنة، قبة، ميضأة، رف أحذية، مكبر صوت، ساعة الأذان، برادة ماء، كرسي'],
  ['شيء تلبسه', 'ثوب، شماغ، عقال، غترة، جزمة، نعال، ساعة، نظارة، جاكيت، طاقية، شراب، بشت'],
  ['شيء تحمله في جيبك أو شنطتك', 'مفتاح، محفظة، جوال، قلم، مناديل، سماعة، شاحن، علكة، بطاقة، نظارة، عطر، مسبحة'],
  ['شيء تأخذه معك للكشتة', 'خيمة، حطب، دلة، فحم، كشاف، زولية، شواية، ثلاجة صغيرة، كراسي، فناجيل، بطانية، ماء'],
  ['مكان تطلع له مع الربع', 'مقهى، مطعم، استراحة، بر، بحر، مول، ملعب، سينما، كورنيش، حديقة، شاليه، بولينغ'],
  ['شيء في السماء', 'شمس، قمر، نجوم، سحاب، طائرة، طيور، قوس قزح، برق، نيزك، منطاد، صاروخ، مذنب'],
  ['شيء يُفتح ويُغلق', 'باب، نافذة، كتاب، عين، فم، شنطة، صنبور، ثلاجة، علبة، مظلة، درج، لابتوب'],
  ['جهاز إلكتروني', 'جوال، لابتوب، تلفزيون، آيباد، بلايستيشن، سماعة، ساعة ذكية، كاميرا، طابعة، راوتر، شاحن متنقل، بروجكتر'],
  ['تطبيق جوال', 'واتساب، سناب شات، إنستغرام، تيك توك، يوتيوب، إكس، توكلنا، أبشر، جاهز، هنقرستيشن، مرسول، نتفليكس'],
  ['عدة أو أداة', 'مطرقة، مفك، منشار، مسمار، كماشة، دريل، شريط قياس، مفتاح ربط، سلم، فرشاة دهان، غراء، شريط لاصق'],
  ['عضو في جسم الإنسان', 'قلب، رئة، كبد، كلية، معدة، عين، أذن، أنف، يد، رجل، مخ، لسان'],
  ['شخصية كرتونية أو بطل خارق', 'سبونج بوب، ميكي ماوس، توم، جيري، كابتن ماجد، بوباي، سنان، النمر الوردي، بكار، باتمان، سوبرمان، سبايدرمان'],
].map(([c, i]) => ({ c, i: S_(i) }));
const unique = {
  id: 'unique', name: 'خلك مختلف', short: 'فكّر مثل ما تبي، بس لا تفكّر مثل غيرك!', min: 2,
  rules: 'كل جولة فئة، مثل «مدينة سعودية». كل مشارك يكتب إجابة صحيحة من جواله سرًا، ثم تنكشف الإجابات معًا. الإجابة الصحيحة التي لم يكتبها غيرك نقطة، والمكررة أو الخاطئة أو المتأخرة لا شيء. التحكيم آلي ويتسامح مع طرق الكتابة («أبها» و«ابها»). الإجابة غير الموجودة في القائمة تُقبل، ولشاشة العرض أو القائد رفضها قبل الاعتماد.',
  fields: () => [Fd.rounds(7, [3, 5, 7, 10], 'عدد الجولات'), Fd.secs(15, [10, 15, 20, 30])],
  start(X, cfg) { begin(X, 'unique', cfg); this.next(X); },
  next(X) {
    const G = X.S.G, cfg = G.cfg; if (G.n >= cfg.rounds) return finishGame(X);
    const x = drawFrom(X, 'unique', UNIQUE);
    Object.assign(G, { n: G.n + 1, qid: qid(), q: x.c, phase: 'q', done: {}, list: null, res: null });
    X.sec = { items: x.i, subs: {} }; X.saveSec(); X.deadline(cfg.secs * 1000); X.commit();
  },
  msg(X, m) {
    const G = X.S.G; if (m.type !== 'answer' || G.phase !== 'q' || m.qid !== G.qid) return;
    const part = X.partOf(m.by), text = String(m.text || '').trim().slice(0, 40); if (!part || !text || X.sec.subs[part]) return;
    X.sec.subs[part] = { text, uid: m.by, t: X.now() }; G.done = G.done || {}; G.done[part] = X.nameOf(m.by); X.saveSec(); X.commit();
    if (X.parts().every(p => X.sec.subs[p])) X.timer('all', 400, () => this.close(X));
  },
  onDeadline(X) { this.close(X); },
  close(X) { // توحيد طرق الكتابة: ما في القائمة يُردّ إلى صيغته فيها، وغيره يُقارن ببعضه
    const G = X.S.G; if (G.phase !== 'q') return; X.clearTimers();
    const items = arr(X.sec.items), unk = [];
    G.list = Object.entries(X.sec.subs || {}).sort((a, b) => a[1].t - b[1].t).map(([part, s]) => {
      const r = Ar.match(s.text, items[0], items.slice(1));
      let key, known = r.ok;
      if (known) key = 'k:' + r.target;
      else { const u = unk.find(u => Ar.match(s.text, u.text).ok); key = u ? u.key : 'u:' + unk.length; if (!u) unk.push({ text: s.text, key }); }
      return { part, name: X.nameOf(s.uid), text: s.text, known, ok: true, key, std: known ? r.target : '' };
    });
    G.deadline = 0;
    if (G.list.length && (X.leaderOn() || G.list.some(s => !s.known))) { G.phase = 'judge'; return X.commit(); }
    this.final(X);
  },
  final(X) {
    const G = X.S.G, list = arr(G.list), cnt = {};
    list.forEach(s => { if (s.ok) cnt[s.key] = (cnt[s.key] || 0) + 1; });
    const won = [];
    list.forEach(s => { s.st = !s.ok ? 'bad' : cnt[s.key] > 1 ? 'dup' : 'win'; if (s.st === 'win') { won.push(s.part); X.award(s.part, 1); } });
    list.sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0); // المتطابقة متجاورة
    G.list = list; G.res = { won }; G.phase = 'rev'; won.length ? Sound.ok() : Sound.bad(); X.commit();
  },
  cmd(X, t, d) {
    const G = X.S.G;
    if (t === 'reveal' && G.phase === 'q') this.close(X);
    if (t === 'mark' && G.phase === 'judge') { const s = arr(G.list).find(x => x.part === d.part); if (s) { s.ok = !!d.ok; G.list = arr(G.list); X.commit(); } }
    if (t === 'confirm' && G.phase === 'judge') this.final(X);
    if (t === 'next' && G.phase === 'rev') this.next(X);
  },
  screen(V) {
    const G = V.G, w = h(`<div class="stage gstage"></div>`);
    w.appendChild(head(V, pill(`الجولة <b class="num">${G.n}</b> من <b class="num">${G.cfg.rounds}</b>`)));
    w.appendChild(h(`<div class="card qbox"><span class="meta">اكتب إجابة صحيحة لا يكتبها غيرك!</span>${esc(G.q)}</div>`));
    if (G.phase === 'q') { w.appendChild(doneChips(V, G.done, 'كتب')); return w; }
    const list = arr(G.list), judge = G.phase === 'judge', edit = judge && V.control;
    if (!list.length) { w.appendChild(h(`<p class="note" style="text-align:center">لم يكتب أحد إجابة</p>`)); }
    else {
      const tag = s => judge ? (s.ok ? (s.known ? '' : '<small>(ليست في القائمة)</small>') : '<small>مرفوضة</small>')
        : s.st === 'win' ? '<b style="color:var(--ok)">✓ منفرد +1</b>' : s.st === 'dup' ? '<b style="color:var(--bad)">✗ مكررة</b>' : '<b style="color:var(--bad)">✗ غير صحيحة</b>';
      const lw = h(`<div class="blist">${list.map(s => { const p = V.partById(s.part); return `<div class="brow ${(judge ? s.ok : s.st === 'win') ? '' : 'foul'}" style="--c:${p.color}" data-part="${esc(s.part)}" ${edit ? 'role="button" tabindex="0"' : ''}>
        <b>${esc(V.teams ? p.name : s.name)}</b>${V.teams ? `<small>${esc(s.name)}</small>` : ''}<span class="spacer"></span><span>«${esc(s.text)}»</span>${s.std && Ar.core(s.std) !== Ar.core(s.text) ? `<small>= ${esc(s.std)}</small>` : ''}${tag(s)}</div>`; }).join('')}</div>`);
      if (edit) $$('[data-part]', lw).forEach(r => r.onclick = () => { const s = list.find(x => x.part === r.dataset.part); V.act('mark', { part: s.part, ok: !s.ok }); });
      w.appendChild(lw);
    }
    if (judge) w.appendChild(h(`<p class="note" style="text-align:center">${edit ? 'اضغط على أي إجابة خاطئة لرفضها، ثم «اعتمد»' : 'بانتظار اعتماد الإجابات…'}</p>`));
    const miss = V.parts().filter(p => !list.some(s => s.part === p.id));
    if (G.phase === 'rev') { // قائمة فارغة تُحذف عند الحفظ، فلا نعتمد على وجود G.res
      const won = arr((G.res || {}).won);
      w.appendChild(h(`<div class="verdict ${won.length ? 'ok' : 'bad'}">${won.length ? `🎯 انفرد بإجابته: ${won.map(p => pc(V, p)).join('، ')} (+1)` : 'لم ينفرد أحد هذه الجولة'}</div>`));
      if (miss.length) w.appendChild(h(`<p class="note" style="text-align:center">لم يكتب في الوقت: ${miss.map(p => pc(V, p.id)).join('، ')}</p>`));
    }
    return w;
  },
  mine(V) {
    const G = V.G, w = h(`<div class="mine"></div>`); if (G.phase !== 'q' || !V.myPart) return w;
    const done = (G.done || {})[V.myPart];
    if (done || mem[G.qid]) { w.appendChild(waitNote(mem[G.qid] ? `كتبت: «${esc(mem[G.qid])}» — بانتظار الكشف` : `كتب زميلك <b>${esc(done)}</b> عن الفريق`)); return w; }
    w.appendChild(waitNote(`<b>${esc(G.q)}</b>: اكتب شيئًا لا يخطر على بال غيرك`));
    w.appendChild(inputBox(V, 'uq', 'إجابتك', t => { mem[G.qid] = t; V.send('answer', { text: t, qid: G.qid }); V.redraw(); }));
    w.appendChild(h(`<p class="note" style="text-align:center;margin:0">إجابة واحدة فقط${V.teams ? '، وأول إجابة من فريقك تُعتمد' : ''}</p>`));
    return w;
  },
  ctrl(V) { const p = V.G.phase; return p === 'q' ? [['أغلق الاستقبال', '', 'reveal']] : p === 'judge' ? [['اعتمد ✔', 'primary big', 'confirm']] : p === 'rev' ? [[V.G.n >= V.G.cfg.rounds ? 'النتيجة' : 'الجولة التالية ←', 'primary big', 'next']] : []; },
};


/* ============ السجل ============ */
export const GAMES = {
  time,
  quiz: mcGame({ id: 'quiz', name: 'أسئلة عامة', short: 'اختيار من متعدد للجميع', rules: 'السؤال وخياراته في كل جوال. الكل يجيب معًا، والإجابة الصحيحة بنقاط حسب الصعوبة، وأسرع إجابة صحيحة +1. في الفرق: أول إجابة من الفريق تُعتمد.',
    pool: cfg => MC.all().filter(x => cfg.diff === 'all' || x.d === cfg.diff), fields: () => [Fd.rounds(10), Fd.diff, Fd.secs(20, [10, 20, 30]), { k: 'scoring', label: 'النقاط', def: 'diff', opts: [['diff', 'حسب الصعوبة 1–3'], ['flat', 'نقطة لكل سؤال']] }] }),
  truefalse: mcGame({ id: 'truefalse', name: 'صح أو خطأ', short: 'قرار سريع من الجوال', rules: 'عبارة واحدة: صح أم خطأ؟ الإجابة الصحيحة نقطة، وأسرع إجابة صحيحة +1.',
    pool: () => BK().truefalse.map(x => ({ q: x.q.replace(/^صح أم خطأ:\s*/, ''), a: Ar.norm(x.a).startsWith('صح') ? 'صح' : 'خطأ', o: ['صح', 'خطأ'], d: x.d })), fields: () => [Fd.rounds(10), Fd.secs(10, [7, 10, 15])] }),
  hilo: mcGame({ id: 'hilo', name: 'أعلى أو أقل', short: 'الرقم الحقيقي أعلى أم أقل؟', rules: 'نعرض رقمًا مرجعيًا: هل الإجابة الحقيقية أعلى منه أم أقل؟ الإجابة الصحيحة نقطة، والأسرع +1.',
    pool: () => BK().estimate.filter(x => Number(x.a) >= 4),
    prep: x => { const a = Number(x.a); let ref; do { ref = Math.round(a * (0.55 + Math.random() * 0.9)); } while (ref === a || ref <= 0); return { q: x.q, sub: `أعلى أم أقل من <b class="num" style="color:var(--gold);font-size:32px">${fmtNum(ref)}</b>؟`, a: a > ref ? '▲ أعلى' : '▼ أقل', o: ['▲ أعلى', '▼ أقل'] }; },
    fields: () => [Fd.rounds(8, [5, 8, 12]), Fd.secs(15, [10, 15, 20])] }),
  link: openGame({ id: 'link', name: 'وش الرابط؟', short: 'أربع كلمات يجمعها شيء واحد', rules: 'أربع كلمات بينها رابط. الكل يكتب الإجابة من جواله: الصحيحة نقطتان، وأول صحيحة +1. التلميح يجعلها نقطة واحدة.',
    pool: () => BK().link, prefix: 'ما الرابط بين:', hint: x => `يبدأ بحرف «${Ar.core(x.a)[0]}» وطوله ${Ar.core(x.a).replace(/ /g, '').length} أحرف`, fields: () => [Fd.rounds(8, [5, 8, 12]), Fd.secs(45)] }),
  proverb: openGame({ id: 'proverb', name: 'كمّل المثل', short: 'أكمل المثل العربي', rules: 'يظهر بداية المثل، والكل يكمله من جواله. التحكيم يتسامح مع الهمزات والتشكيل والتاء والهاء.',
    pool: () => BK().proverb, prefix: 'أكمل المثل', hint: x => `أول كلمة تبدأ بـ «${x.a.split(' ')[0].slice(0, 2)}»`, fields: () => [Fd.rounds(8, [5, 8, 12]), Fd.secs(30)] }),
  islamic: openGame({ id: 'islamic', name: 'إسلاميات', short: 'أسئلة دينية بإجابة مكتوبة', rules: 'أسئلة في السيرة والقرآن والفقه الميسّر. الكل يكتب الإجابة من جواله.',
    pool: () => BK().islamic, hint: x => `عدد كلمات الإجابة: ${x.a.split(' ').length}`, fields: () => [Fd.rounds(8, [5, 8, 12]), Fd.secs(30)] }),
  who: cluesGame({ id: 'who', name: 'مين أنا؟', short: 'تلميحات تنكشف تدريجيًا', q: 'من أنا؟', rules: 'التلميحات تنكشف تلقائيًا. من يكتب الإجابة الصحيحة أولًا يأخذ نقاط التلميحات المتبقية. لكل لاعب محاولة واحدة مع كل تلميح.',
    pool: () => BK().who, fields: () => [Fd.rounds(5, [3, 5, 8]), { k: 'gap', label: 'تلميح جديد كل', def: 12, opts: [[8, '8 ث'], [12, '12 ث'], [20, '20 ث']] }] }),
  career: cluesGame({ id: 'career', name: 'مسيرة لاعب', short: 'خمّن اللاعب من أنديته', q: 'من اللاعب؟ أنديته بالترتيب', rules: 'تظهر أندية اللاعب بالترتيب. من يعرفه أولًا يأخذ نقاط التلميحات المتبقية.',
    pool: () => BK().career, fields: () => [Fd.rounds(5, [3, 5, 8]), { k: 'gap', label: 'نادٍ جديد كل', def: 10, opts: [[6, '6 ث'], [10, '10 ث'], [15, '15 ث']] }] }),
  estimate, family, spy, charades, bomb, unique,
};
Object.entries(GAMES).forEach(([id, g]) => { g.id = id; g.icon = g.icon || id; });
export const GAME_ORDER = ['unique', 'time', 'quiz', 'truefalse', 'link', 'proverb', 'islamic', 'who', 'career', 'estimate', 'hilo', 'family', 'spy', 'charades', 'bomb'];
export { gainTable };
