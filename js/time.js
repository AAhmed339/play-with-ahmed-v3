/* تحدي الوقت — قياس بزمن الحدث عالي الدقة (event.timeStamp) لا بزمن تنفيذ الكود */
'use strict';

App.routes.time = view => {
  const { body } = gameShell(view, { title: 'تحدي الوقت', icon: ICONS.time });
  const cfg = Object.assign({ mode: 'fast', vis: 'fade' }, Store.get('timecfg', {}));
  if (!['fast', 'feel', 'sword'].includes(cfg.mode)) cfg.mode = 'fast';

  const seg = (key, opts) => `<div class="seg" data-k="${key}">${opts.map(([v, l]) => `<button data-v="${v}" class="${cfg[key] === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  body.appendChild(h(`<div class="card stage">
    <div class="field"><label>نوع التحدي</label>${seg('mode', [['fast', '⚡ من أسرع'], ['feel', '💡 خمّن الوقت'], ['sword', '⚔️ السيف']])}</div>
    <p class="note" data-for="fast">${U('كل فريق يضغط تشغيل ثم إيقاف بأسرع ما يمكن. الأقل زمنًا يفوز بنقطة.')}</p>
    <p class="note" data-for="feel">${U('يضيء المصباح مدة عشوائية بين 1.5 و9 ثوانٍ، وكل فريق يكتب تقديره بالثواني. الأقرب يفوز.')} من يصيب بفارق 20 ملّي ثانية أو أقل يأخذ نقطة إضافية.</p>
    <p class="note" data-for="sword">${U('أوقف المؤقت عند 10 ثوانٍ بالضبط. الأقرب يفوز بنقطة، ومن يصيب بفارق 20 ملّي ثانية أو أقل يأخذ نقطة إضافية.')}</p>
    <div class="field" data-for="sword"><label>رؤية المؤقت</label>${seg('vis', [['show', 'ظاهر طوال الوقت'], ['fade', 'يختفي بعد 3 ثوانٍ'], ['blind', 'مخفي تمامًا']])}</div>
    <div class="row"><button class="btn primary big" data-start>ابدأ الجولة</button></div></div>`));
  const sync = () => $$('[data-for]', body).forEach(e => e.classList.toggle('hidden', e.dataset.for !== cfg.mode));
  $$('.seg', body).forEach(s => s.onclick = e => { const b = e.target.closest('button'); if (!b) return; cfg[s.dataset.k] = b.dataset.v; $$('button', s).forEach(x => x.classList.toggle('on', x === b)); Store.set('timecfg', cfg); sync(); });
  sync();
  $('[data-start]', body).onclick = () => cfg.mode === 'feel' ? feelRound(body) : stopRound(body, cfg);
};

function fmtS(ms) { return (ms / 1000).toFixed(3); }
function fmtDiff(ms) { const s = ms >= 0 ? '+' : '−'; return `${s}${Math.abs(ms).toFixed(0)} ms`; }

function scoreRound(results, noBonus) { // results: [{i, err}] -> awards
  const valid = results.filter(r => Number.isFinite(r.err));
  if (!valid.length) return [];
  const best = Math.min(...valid.map(r => Math.abs(r.err)));
  const gained = App.teams.map(() => 0);
  valid.forEach(r => { if (Math.abs(r.err) === best) gained[r.i] += 1; if (!noBonus && Math.abs(r.err) <= 20) gained[r.i] += 1; });
  gained.forEach((g, i) => g && App.award(i, g, true));
  return gained;
}

function resultsTable(results, unit, noDiff) {
  const sorted = results.slice().sort((a, b) => Math.abs(a.err) - Math.abs(b.err));
  return `<table class="res"><tr><th>#</th><th>${U('الفريق')}</th><th>${unit}</th>${noDiff ? '' : '<th>الفارق</th>'}</tr>${sorted.map((r, k) => {
    const t = App.teams[r.i];
    return `<tr><td>${k + 1}</td><td style="color:${t.color};font-weight:700">${esc(t.name)}</td><td class="num">${r.shown}</td>${noDiff ? '' : `<td class="num">${Number.isFinite(r.err) ? fmtDiff(r.err) : '—'}</td>`}</tr>`;
  }).join('')}</table>`;
}

function stopRound(body, cfg) {
  const fast = cfg.mode === 'fast', target = fast ? 0 : 10000; // السيف: 10 ثوانٍ بالضبط
  const results = []; let ti = 0;
  const next = () => {
    if (ti >= App.teams.length) return finish();
    const i = ti; App.setTurn(i);
    const t = App.teams[i], member = App.nextMember(i);
    body.innerHTML = '';
    body.appendChild(h(`<div class="stage">
      <div class="target">${fast ? '⚡ شغّل وأوقف بأسرع ما يمكن' : `⚔️ الهدف: <b class="num">${fmtS(target)}</b> ثانية`} — دور <b style="color:${t.color}">${esc(t.name)}</b>${member ? ` (يلعب: <b>${esc(member)}</b>)` : ''}</div>
      <div class="bigclock num">0.000</div>
      <button class="pad ready">اضغط للبدء</button>
      <p class="kbdhint">أو استخدم <kbd>مسافة</kbd> — يُقاس الزمن من لحظة الضغط الفعلية</p></div>`));
    const clock = $('.bigclock', body), pad = $('.pad', body);
    let t0 = null, raf, done = false;
    const tickClock = () => {
      const el = performance.now() - t0;
      const hide = !fast && (cfg.vis === 'blind' || (cfg.vis === 'fade' && el > 3000));
      clock.classList.toggle('blind', hide);
      clock.textContent = hide ? '?.???' : fmtS(el);
      raf = requestAnimationFrame(tickClock);
    };
    const press = ts => {
      if (done) return;
      if (t0 === null) { t0 = ts; Sound.ready(); pad.className = 'pad run'; pad.textContent = 'اضغط للإيقاف'; raf = requestAnimationFrame(tickClock); return; }
      done = true; cancelAnimationFrame(raf);
      const el = ts - t0, err = el - target;
      clock.classList.remove('blind'); clock.textContent = fmtS(el);
      !fast && Math.abs(err) <= 100 ? Sound.ok() : Sound.go();
      results.push({ i, err, shown: fmtS(el) + ' ث' });
      pad.className = 'pad'; pad.innerHTML = fast ? `${fmtS(el)} ث` : `${fmtDiff(err)} عن الهدف`;
      setTimeout(() => {
        body.querySelector('.stage').appendChild(h(`<div class="row center"><button class="btn primary big">${ti + 1 < App.teams.length ? U('الفريق التالي') : 'النتيجة'}</button></div>`)).querySelector('button').onclick = () => { ti++; next(); };
      }, 300);
    };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); press(e.timeStamp); });
    const kd = e => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && !done) { e.preventDefault(); press(e.timeStamp); } };
    document.addEventListener('keydown', kd);
    App.onLeave(() => { cancelAnimationFrame(raf); document.removeEventListener('keydown', kd); });
  };
  const finish = () => {
    App.setTurn(-1);
    const gained = scoreRound(results, fast);
    body.innerHTML = '';
    body.appendChild(h(`<div class="card"><h2>${fast ? '⚡ من أسرع؟ الأقل زمنًا يفوز' : `نتيجة الجولة — الهدف <span class="num">${fmtS(target)}</span> ث`}</h2>${resultsTable(results, 'الزمن', fast)}</div>`));
    const end = h('<div></div>'); body.appendChild(end);
    endScreen(end, gained, () => stopRound(body, cfg));
  };
  next();
}

function feelRound(body) {
  const dur = 1500 + rand(7501); // 1.500 – 9.000 ث
  body.innerHTML = '';
  body.appendChild(h(`<div class="stage"><div class="target">راقبوا المصباح جيدًا…</div><div class="lamp"></div><div class="bigclock num" style="font-size:72px">3</div></div>`));
  const lamp = $('.lamp', body), cd = $('.bigclock', body);
  let timers = [];
  App.onLeave(() => timers.forEach(clearTimeout));
  [3, 2, 1].forEach((n, k) => timers.push(setTimeout(() => { cd.textContent = n; Sound.tick(); }, k * 800)));
  timers.push(setTimeout(() => {
    cd.textContent = ''; let on = 0;
    requestAnimationFrame(t => {                 // نربط التشغيل والإطفاء بإطارات العرض الفعلية
      on = t; lamp.classList.add('on'); Sound.ready();
      const off = now => { if (now - on >= dur) { lamp.classList.remove('on'); Sound.ready(); ask(); } else requestAnimationFrame(off); };
      requestAnimationFrame(off);
    });
  }, 2400));
  const ask = () => {
    const row = h(`<div class="teamrow">${App.teams.map((t, i) => `<div class="teaminput" style="--c:${t.color}"><label>${esc(t.name)}</label><input inputmode="decimal" placeholder="مثال 4.5" data-i="${i}"></div>`).join('')}</div>`);
    const st = $('.stage', body); $('.target', st).textContent = 'كم ثانية أضاء المصباح؟';
    st.appendChild(row);
    const btn = h(`<div class="row center"><button class="btn primary big">اكشف المدة</button></div>`); st.appendChild(btn);
    $('input', row).focus();
    $('button', btn).onclick = () => {
      const results = $$('input', row).map(inp => {
        const v = parseFloat(Ar.norm(inp.value).replace(',', '.'));
        return { i: +inp.dataset.i, err: Number.isFinite(v) ? v * 1000 - dur : NaN, shown: Number.isFinite(v) ? v.toFixed(2) + ' ث' : '—' };
      });
      const gained = scoreRound(results);
      body.innerHTML = '';
      body.appendChild(h(`<div class="card"><h2>المدة الحقيقية: <span class="num" style="color:var(--gold)">${fmtS(dur)}</span> ثانية</h2>${resultsTable(results, 'التقدير')}</div>`));
      const end = h('<div></div>'); body.appendChild(end);
      endScreen(end, gained, () => feelRound(body));
    };
  };
}
