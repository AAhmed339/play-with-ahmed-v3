/* تحدي الأزرار — ترتيب الضغطات بزمن الحدث عالي الدقة، مع كشف الضغط المبكر */
'use strict';

/* حتى 4 مشاركين: مفاتيح متباعدة. أكثر من ذلك: صف مفاتيح متتالي (حتى 12) */
const KEYS4 = [['KeyA', 'A', 'ش'], ['KeyL', 'L', 'م'], ['KeyZ', 'Z', 'ئ'], ['KeyM', 'M', 'ة']];
const KEYS12 = [['KeyQ', 'Q', 'ض'], ['KeyW', 'W', 'ص'], ['KeyE', 'E', 'ث'], ['KeyR', 'R', 'ق'], ['KeyT', 'T', 'ف'], ['KeyY', 'Y', 'غ'], ['KeyA', 'A', 'ش'], ['KeyS', 'S', 'س'], ['KeyD', 'D', 'ي'], ['KeyF', 'F', 'ب'], ['KeyG', 'G', 'ل'], ['KeyH', 'H', 'ا']];
const buzzKeys = () => App.teams.length <= 4 ? KEYS4 : KEYS12;

App.routes.buzzers = view => {
  const { body } = gameShell(view, { title: 'تحدي الأزرار', icon: ICONS.buzzers });
  const cfg = Object.assign({ withQ: true, pts: 1 }, Store.get('buzzcfg', {}));
  const BK = buzzKeys();
  const pool = [...window.CURATED.map(x => ({ q: x.q, a: x.o[0] })), ...window.BANK.quiz, ...window.BANK.islamic];

  let phase = 'idle', goAt = 0, presses = [], fouls = new Set(), queueIdx = 0, timer, q = null;
  body.appendChild(h(`<div class="stage">
    <div class="row"><label class="pill"><input type="checkbox" data-withq ${cfg.withQ ? 'checked' : ''}> اعرض سؤالًا عند الانطلاق</label>
      <span class="spacer"></span><span class="pill">${U('كل فريق يضغط زره مرة واحدة — الضغط قبل الضوء الأخضر يُقصي الفريق من الجولة')}</span></div>
    <div class="light"></div>
    <div class="qbox hidden" data-q></div><div class="answer hidden" data-a></div>
    <div class="buzzgrid">${App.teams.map((t, i) => `<div class="buzz" data-i="${i}" style="--c:${t.color}"><b>${esc(t.name)}</b><span class="rank"></span><span class="num" data-ms></span><kbd>${BK[i][1]} / ${BK[i][2]}</kbd></div>`).join('')}</div>
    <div class="judge" data-ctrl></div>
    <p class="kbdhint">${U('على شاشة لمس: كل فريق يلمس مربعه (يدعم اللمس المتعدد). على الحاسب: مفاتيح الفرق الموضحة.')} <kbd>Enter</kbd> لبدء جولة.</p></div>`));
  const light = $('.light', body), ctrl = $('[data-ctrl]', body), qbox = $('[data-q]', body), abox = $('[data-a]', body);
  $('[data-withq]', body).onchange = e => { cfg.withQ = e.target.checked; Store.set('buzzcfg', cfg); };

  const pads = $$('.buzz', body);
  const resetPads = () => pads.forEach(p => { p.classList.remove('hit', 'foul'); $('.rank', p).textContent = ''; $('[data-ms]', p).textContent = ''; });
  const setCtrl = html => { ctrl.innerHTML = html; };

  const arm = () => {
    clearTimeout(timer); resetPads(); presses = []; fouls = new Set(); queueIdx = 0; App.setTurn(-1);
    qbox.classList.add('hidden'); abox.classList.add('hidden');
    phase = 'wait'; light.className = 'light wait'; Sound.ready();
    setCtrl(`<span class="pill">استعدوا…</span>`);
    const delay = 1200 + rand(2300); // تأخير عشوائي يمنع التوقع
    timer = setTimeout(() => requestAnimationFrame(t => {
      if (phase !== 'wait') return;
      phase = 'go'; goAt = t; light.className = 'light go'; Sound.go();
      if (cfg.withQ) { q = App.draw('buzz', pool); qbox.textContent = q.q; abox.textContent = q.a; qbox.classList.remove('hidden'); }
      setCtrl(`<span class="pill">اضغطوا الآن!</span><button class="btn" data-stop>إنهاء الاستقبال</button>`);
      $('[data-stop]', ctrl).onclick = judge;
    }), delay);
  };

  const press = (i, ts) => {
    if (i >= App.teams.length) return;
    if (phase === 'wait') {
      if (fouls.has(i)) return; fouls.add(i); pads[i].classList.add('foul'); $('.rank', pads[i]).textContent = 'مبكر!'; Sound.bad();
      if (fouls.size === App.teams.length) { phase = 'idle'; clearTimeout(timer); light.className = 'light'; setCtrl(`<span class="pill">الجميع ضغط مبكرًا!</span><button class="btn primary" data-arm>جولة جديدة</button>`); $('[data-arm]', ctrl).onclick = arm; }
      return;
    }
    if (phase !== 'go' || fouls.has(i) || presses.some(p => p.i === i)) return;
    if (ts < goAt) { phase = 'wait'; press(i, ts); phase = 'go'; return; } // حدث سبق الضوء الأخضر فعليًا
    presses.push({ i, dt: ts - goAt });
    presses.sort((a, b) => a.dt - b.dt); // الترتيب بزمن الحدث لا بترتيب الوصول للمعالج
    presses.forEach((p, k) => { const el = pads[p.i]; el.classList.add('hit'); $('.rank', el).textContent = k + 1; $('[data-ms]', el).textContent = (k ? '+' + (p.dt - presses[0].dt).toFixed(1) + ' ms' : (p.dt / 1000).toFixed(3) + ' ث'); });
    if (presses.length === 1) Sound.tone(660, .15, 'square', .14);
    if (presses.length + fouls.size >= App.teams.length) setTimeout(judge, 150);
  };

  const judge = () => {
    if (phase !== 'go') return; phase = 'judge';
    if (!presses.length) { setCtrl(`<span class="pill">لم يضغط أحد</span><button class="btn" data-reveal>إظهار الإجابة</button><button class="btn primary" data-arm>جولة جديدة</button>`); bindCommon(); return; }
    turnTo(0);
  };
  const turnTo = k => {
    queueIdx = k;
    if (k >= presses.length) { App.setTurn(-1); setCtrl(`<span class="pill">${U('لا يوجد فريق آخر')}</span><button class="btn" data-reveal>إظهار الإجابة</button><button class="btn primary" data-arm>جولة جديدة</button>`); bindCommon(); return; }
    const i = presses[k].i; App.setTurn(i);
    setCtrl(`<span class="pill">يجيب الآن: <b style="color:${App.teams[i].color}">${esc(App.teams[i].name)}</b></span>
      <button class="btn ok" data-right>صحيح ✔</button><button class="btn bad" data-wrong>خطأ ✘</button><button class="btn" data-reveal>إظهار الإجابة</button><button class="btn ghost" data-arm>جولة جديدة</button>`);
    $('[data-right]', ctrl).onclick = () => { App.award(i, cfg.pts); Sound.ok(); abox.classList.remove('hidden'); App.setTurn(-1); setCtrl(`<button class="btn primary big" data-arm>جولة جديدة</button>`); bindCommon(); };
    $('[data-wrong]', ctrl).onclick = () => { Sound.bad(); pads[i].classList.add('foul'); turnTo(k + 1); };
    bindCommon();
  };
  const bindCommon = () => {
    const a = $('[data-arm]', ctrl); if (a) a.onclick = arm;
    const r = $('[data-reveal]', ctrl); if (r) r.onclick = () => abox.classList.remove('hidden');
  };

  setCtrl(`<button class="btn primary big" data-arm>ابدأ جولة</button>`); bindCommon();

  pads.forEach((p, i) => p.addEventListener('pointerdown', e => { e.preventDefault(); press(i, e.timeStamp); }));
  const kd = e => {
    if (e.repeat || e.target.tagName === 'INPUT') return;
    const i = BK.findIndex(k => k[0] === e.code);
    if (i >= 0) { e.preventDefault(); press(i, e.timeStamp); return; }
    if (e.key === 'Enter' && (phase === 'idle' || phase === 'judge')) { e.preventDefault(); arm(); }
  };
  document.addEventListener('keydown', kd);
  return () => { clearTimeout(timer); document.removeEventListener('keydown', kd); };
};
