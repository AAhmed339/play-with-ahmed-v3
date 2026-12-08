/* لعبة الحروف — لوحة سداسية 5×5، فريق يصل الضفتين الجانبيتين وفريق يصل الأعلى بالأسفل */
'use strict';

const LET = (() => {
  const N = 5;
  const neighbors = (r, c) => {
    const odd = r % 2 === 1;
    const d = odd ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]];
    return d.map(([dr, dc]) => [r + dr, c + dc]).filter(([a, b]) => a >= 0 && a < N && b >= 0 && b < N);
  };
  /** يعيد خلايا المسار الفائز أو null. side 0: من العمود الأول إلى الأخير، side 1: من الصف الأول إلى الأخير */
  const winPath = (own, who, side) => {
    const starts = []; for (let k = 0; k < N; k++) { const [r, c] = side === 0 ? [k, 0] : [0, k]; if (own[r][c] === who) starts.push([r, c]); }
    const prev = new Map(), key = (r, c) => r * N + c, q = [...starts];
    starts.forEach(([r, c]) => prev.set(key(r, c), null));
    while (q.length) {
      const [r, c] = q.shift();
      if ((side === 0 && c === N - 1) || (side === 1 && r === N - 1)) {
        const path = []; let k = key(r, c); while (k !== null) { path.push(k); k = prev.get(k); } return path;
      }
      for (const [a, b] of neighbors(r, c)) if (own[a][b] === who && !prev.has(key(a, b))) { prev.set(key(a, b), key(r, c)); q.push([a, b]); }
    }
    return null;
  };
  return { N, neighbors, winPath };
})();

App.routes.letters = view => {
  const { body, meta } = gameShell(view, { title: 'لعبة الحروف', icon: ICONS.letters });
  const B = window.BANK.letters;
  const cfg = Object.assign({ a: 0, b: 1, secs: 20 }, Store.get('letcfg', {}));
  if (cfg.a >= App.teams.length) cfg.a = 0; if (cfg.b >= App.teams.length || cfg.b === cfg.a) cfg.b = cfg.a === 0 ? 1 : 0;

  const setup = () => {
    body.innerHTML = '';
    const sel = k => `<select data-k="${k}">${App.teams.map((t, i) => `<option value="${i}" ${cfg[k] === i ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>`;
    body.appendChild(h(`<div class="card stage">
      <p class="lead">${U(`اختاروا حرفًا، وأجيبوا عن سؤال تبدأ إجابته بذلك الحرف. الخلية تصبح بلون الفريق الذي أجاب صحيحًا. أول فريق يصنع طريقًا متصلًا بين ضفتيه يفوز.`)}</p>
      <div class="row"><div class="field"><label>${U('فريق الضفتين اليمنى واليسرى')} ↔</label>${sel('a')}</div>
      <div class="field"><label>${U('فريق الأعلى والأسفل')} ↕</label>${sel('b')}</div>
      <div class="field"><label>مهلة السؤال</label><select data-k="secs">${[15, 20, 30, 45].map(s => `<option ${cfg.secs === s ? 'selected' : ''} value="${s}">${s} ثانية</option>`).join('')}</select></div></div>
      <div class="row"><button class="btn primary big" data-go-board>ابدأ اللوحة</button></div></div>`));
    $$('select', body).forEach(s => s.onchange = () => { cfg[s.dataset.k] = +s.value; });
    $('[data-go-board]', body).onclick = () => { if (cfg.a === cfg.b) return toast(U('اختر فريقين مختلفين')); Store.set('letcfg', cfg); board(); };
  };

  const board = () => {
    const N = LET.N;
    const letters = shuffle(Object.keys(B).filter(k => B[k].length)).slice(0, N * N);
    const own = Array.from({ length: N }, () => Array(N).fill(-1)); // -1 فارغ، 0 فريق a، 1 فريق b
    const T = [App.teams[cfg.a], App.teams[cfg.b]];
    let finished = false, picker = 0;
    body.innerHTML = '';
    const R = 58, W = Math.sqrt(3) * R, pad = 34;
    const vw = W * N + W / 2 + pad * 2, vh = R * 1.5 * (N - 1) + 2 * R + pad * 2;
    const cx = (r, c) => pad + W / 2 + c * W + (r % 2 ? W / 2 : 0), cy = r => pad + R + r * R * 1.5;
    const pts = (x, y) => Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 180 * (60 * k - 30); return `${(x + R * Math.cos(a)).toFixed(1)},${(y + R * Math.sin(a)).toFixed(1)}`; }).join(' ');
    let cells = '';
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) cells += `<g class="hex" data-r="${r}" data-c="${c}" tabindex="0" role="button" aria-label="حرف ${letters[r * N + c]}"><polygon points="${pts(cx(r, c), cy(r))}" fill="#ffffff"/><text x="${cx(r, c)}" y="${cy(r) + 12}" text-anchor="middle">${letters[r * N + c]}</text></g>`;
    const svg = `<svg viewBox="0 0 ${vw.toFixed(0)} ${vh.toFixed(0)}" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="${vw}" height="${pad}" rx="12" fill="${T[1].color}"/><rect x="0" y="${vh - pad}" width="${vw}" height="${pad}" rx="12" fill="${T[1].color}"/>
      <rect x="0" y="0" width="${pad}" height="${vh}" rx="12" fill="${T[0].color}"/><rect x="${vw - pad}" y="0" width="${pad}" height="${vh}" rx="12" fill="${T[0].color}"/>
      ${cells}</svg>`;
    body.appendChild(h(`<div class="stage">
      <div class="legend"><span><i style="background:${T[0].color}"></i>${esc(T[0].name)}: يمين ↔ يسار</span><span><i style="background:${T[1].color}"></i>${esc(T[1].name)}: أعلى ↕ أسفل</span><span class="pill" data-picker></span></div>
      <div class="hexwrap">${svg}</div>
      <p class="kbdhint">اضغط خلية مملوكة لإلغاء ملكيتها عند الخطأ في التحكيم.</p></div>`));
    const showPicker = () => { $('[data-picker]', body).innerHTML = `يختار الآن: <b style="color:${T[picker].color}">${esc(T[picker].name)}</b>`; App.setTurn(picker ? cfg.b : cfg.a); };
    showPicker();
    const paint = () => $$('.hex', body).forEach(g => { const o = own[g.dataset.r][g.dataset.c]; $('polygon', g).setAttribute('fill', o < 0 ? '#ffffff' : T[o].color); g.classList.toggle('own', o >= 0); });

    const checkWin = () => {
      for (const who of [0, 1]) {
        const path = LET.winPath(own, who, who);
        if (path) {
          finished = true; path.forEach(k => $(`.hex[data-r="${Math.floor(k / N)}"][data-c="${k % N}"]`, body).classList.add('win'));
          App.award(who ? cfg.b : cfg.a, 1, true); App.setTurn(-1);
          const gained = App.teams.map((_, i) => i === (who ? cfg.b : cfg.a) ? 1 : 0);
          setTimeout(() => { const end = h('<div></div>'); body.appendChild(end); endScreen(end, gained, board); end.scrollIntoView({ behavior: 'smooth' }); }, 700);
          return;
        }
      }
    };

    const ask = (r, c) => {
      const L = letters[r * N + c];
      const pool = B[L];
      const used = new Set(); let q;
      const nextQ = () => { const rest = pool.filter(x => !used.has(x.q)); q = rest.length ? App.draw('let:' + L, rest) : App.draw('let:' + L, pool); used.add(q.q); };
      nextQ();
      const card = openModal(`<div class="stage">
        <div class="row"><span class="pill" style="font-size:28px;color:var(--gold)">${L}</span><span class="spacer"></span><div data-timer></div></div>
        <div class="qbox" data-q></div><div class="answer hidden" data-a></div><div data-judge></div>
        <div data-award></div>
        <div class="row center"><button class="btn" data-show>إظهار الإجابة</button><button class="btn" data-other>سؤال آخر</button><button class="btn ghost" data-close>إغلاق</button></div></div>`);
      let timer;
      const show = () => {
        $('[data-q]', card).innerHTML = `<span class="meta">${q.d === 'easy' ? 'سهل' : q.d === 'hard' ? 'صعب' : 'متوسط'}</span>${esc(q.q)}`;
        $('[data-a]', card).classList.add('hidden'); $('[data-a]', card).textContent = q.a + (q.al ? ` (أو: ${q.al.join('، ')})` : '');
        timer && timer.stop(); timer = countdown($('[data-timer]', card), cfg.secs, { onEnd: () => $('[data-a]', card).classList.remove('hidden') });
      };
      show();
      $('[data-judge]', card).appendChild(judgeBox(() => ({ a: q.a, al: q.al }), r2 => { if (r2.ok) { timer.stop(); $('[data-a]', card).classList.remove('hidden'); } }));
      const give = who => { timer.stop(); own[r][c] = who; picker = who; closeModal(); paint(); Sound.ok(); showPicker(); checkWin(); };
      const aw = h(`<div class="judge"><span class="pill">الخلية لـ</span></div>`);
      [0, 1].forEach(who => { const b = h(`<button class="btn team" style="--c:${T[who].color}">${esc(T[who].name)}</button>`); b.onclick = () => give(who); aw.appendChild(b); });
      $('[data-award]', card).appendChild(aw);
      $('[data-show]', card).onclick = () => { timer.stop(); $('[data-a]', card).classList.remove('hidden'); };
      $('[data-other]', card).onclick = () => { nextQ(); show(); };
      $('[data-close]', card).onclick = () => { timer.stop(); closeModal(); };
      $('#modal').onclose = () => timer && timer.stop();
      $('input', card).focus();
    };

    $$('.hex', body).forEach(g => {
      const act = () => {
        if (finished) return;
        const r = +g.dataset.r, c = +g.dataset.c;
        if (own[r][c] >= 0) { confirmBox('إلغاء ملكية هذه الخلية؟', () => { own[r][c] = -1; paint(); }); return; }
        ask(r, c);
      };
      g.addEventListener('click', act);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
    });
  };
  setup();
  meta.innerHTML = `<span class="pill">${Object.values(B).reduce((a, x) => a + x.length, 0)} سؤال حروف</span>`;
};
