/* الرئيسية وإعداد الفرق */
'use strict';

App.routes.home = view => {
  const P = window.PARTY_GAMES;
  view.appendChild(h(`<div>
    <div class="hero"><div><h1>العب مع أحمد</h1>
      <p class="lead">منصة ألعاب جماعية عربية تعمل على شاشة واحدة — تلفاز أو جهاز عرض أو جوال يتنقل بين اللاعبين. بدون إنترنت، بدون حسابات، وبتحكيم آلي دقيق.</p>
      <div class="row"><button class="btn primary" data-go="teams">⚙ ${App.isTeams ? 'الفرق' : 'اللاعبون'} (${App.teams.length})</button><a class="btn" href="online.html">📱 لعب جماعي: كل لاعب من جواله</a><span class="note">النقاط محفوظة تلقائيًا على هذا الجهاز</span></div></div>
      <img src="assets/ahmed.png" alt="أحمد"></div>
    <div class="grid four">
      <button class="card tile" data-go="time"><span class="tag">دقة بالملّي ثانية</span><span class="ic">${ICONS.time}</span><b>تحدي الوقت</b><small>أوقف المؤقت عند الثانية المطلوبة دون أن تراه، وقدّر المدد الزمنية بإحساسك.</small></button>
      <button class="card tile" data-go="letters"><span class="tag">${App.isTeams ? 'فريقان' : 'لاعبان'}</span><span class="ic">${ICONS.letters}</span><b>لعبة الحروف</b><small>لوحة خلايا سداسية؛ أجب عن سؤال الحرف واصنع طريقًا متصلًا بين ضفتيك.</small></button>
      <button class="card tile" data-go="party"><span class="tag">${P.length} لعبة</span><span class="ic">${ICONS.party}</span><b>لمّة أحمد</b><small>أسئلة، روابط، أمثال، مين أنا، إجابات الناس، الجاسوس، القنبلة والمزيد.</small></button>
      <button class="card tile" data-go="buzzers"><span class="tag">كشف الضغط المبكر</span><span class="ic">${ICONS.buzzers}</span><b>تحدي الأزرار</b><small>من يضغط أولًا؟ ترتيب دقيق بفوارق الملّي ثانية مع لوحة مفاتيح أو لمس متعدد.</small></button>
    </div>
    <h2 class="section-title">ألعاب لمّة أحمد</h2>
    <div class="grid">${P.map(g => `<button class="card tile mini" data-party="${g.id}"><span class="ic">${g.icon}</span><span class="tx"><b>${esc(g.name)}</b><small>${esc(g.short)}</small></span></button>`).join('')}</div>
  </div>`));
  $$('[data-party]', view).forEach(b => b.onclick = () => App.go('party', { id: b.dataset.party }));
};

App.routes.teams = view => {
  const { body } = gameShell(view, { title: 'المشاركون والإعدادات', icon: '' });
  const render = () => {
    body.innerHTML = '';
    const isT = App.isTeams, [MIN, MAX] = LIMITS[App.mode];
    body.appendChild(h(`<div class="card stage">
      <div class="field"><label>طريقة اللعب</label><div class="seg" data-mode>
        <button data-v="teams" class="${isT ? 'on' : ''}">فرق (لكل فريق لاعبون)</button>
        <button data-v="players" class="${!isT ? 'on' : ''}">كل لاعب لحاله</button></div></div>
      <p class="note">${isT ? `من ${MIN} إلى ${MAX} فرق. اكتب أسماء لاعبي كل فريق ليتناوبوا على الإجابة، وسيظهر اسم صاحب الدور في كل سؤال. الأسماء اختيارية.`
        : `من ${MIN} إلى ${MAX} لاعبين، كل لاعب له نقاطه ودوره.`} لكل طريقة قائمتها ونقاطها المحفوظة.</p></div>`));
    $('[data-mode]', body).onclick = e => { const b = e.target.closest('button'); if (b) { App.setMode(b.dataset.v); render(); } };

    const list = h(`<div class="stage" style="margin-top:14px"></div>`);
    App.teams.forEach((t, i) => {
      const row = h(`<div class="teamedit" style="--c:${t.color}"><span class="swatch"></span>
        <input type="text" value="${esc(t.name)}" maxlength="24" aria-label="${isT ? 'اسم الفريق' : 'اسم اللاعب'}">
        <div class="row"><span class="pill">النقاط <b class="num">${t.score}</b></span>${App.teams.length > MIN ? '<button class="btn bad" data-del>حذف</button>' : ''}</div></div>`);
      $('input', row).oninput = e => { t.name = e.target.value.trim() || (isT ? 'فريق ' : 'لاعب ') + (i + 1); App.saveTeams(); App.renderScores(); };
      const del = $('[data-del]', row);
      if (del) del.onclick = () => confirmBox(`حذف «${t.name}»؟`, () => { App.teams.splice(i, 1); App.init(); App.history = []; App.saveTeams(); App.renderScores(); render(); });
      if (isT) {
        const mem = h(`<div class="members">${t.members.map((m, k) => `<span class="mchip">${esc(m)}<button data-k="${k}" aria-label="حذف ${esc(m)}">×</button></span>`).join('')}
          <input type="text" maxlength="20" placeholder="+ أضف لاعبًا ثم Enter"></div>`);
        const inp = $('input', mem);
        const addM = () => { const n = inp.value.trim(); inp.value = ''; if (!n) return; if (t.members.includes(n)) return toast('الاسم موجود في الفريق'); t.members.push(n); App.saveTeams(); render(); setTimeout(() => $$('.members input', body)[i]?.focus(), 0); };
        inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); addM(); } };
        inp.onblur = () => { if (inp.value.trim()) addM(); };
        $$('[data-k]', mem).forEach(b => b.onclick = () => { t.members.splice(+b.dataset.k, 1); t.ptr = 0; App.saveTeams(); render(); });
        row.appendChild(mem);
      }
      list.appendChild(row);
    });
    body.appendChild(list);
    const actions = h(`<div class="row" style="margin-top:14px">
      ${App.teams.length < MAX ? `<button class="btn primary" data-add>+ إضافة ${isT ? 'فريق' : 'لاعب'}</button>` : ''}
      <button class="btn" data-zero>تصفير النقاط</button>
      <button class="btn" data-fresh>إعادة ضبط الأسئلة المستخدمة</button></div>`);
    const add = $('[data-add]', actions);
    if (add) add.onclick = () => { App.teams.push(newEntry(App.mode, App.teams.length)); App.init(); App.saveTeams(); App.renderScores(); render(); };
    $('[data-zero]', actions).onclick = () => confirmBox(U('تصفير نقاط جميع الفرق؟'), () => { App.teams.forEach(t => t.score = 0); App.history = []; App.saveTeams(); App.renderScores(); render(); });
    $('[data-fresh]', actions).onclick = () => { Object.keys(localStorage).filter(k => k.startsWith('pwa3:used:')).forEach(k => localStorage.removeItem(k)); toast('ستظهر جميع الأسئلة من جديد'); };
    body.appendChild(actions);
    const B = window.BANK, total = B.quiz.length + window.CURATED.length + B.islamic.length + B.link.length + B.proverb.length + B.truefalse.length + B.who.length + B.career.length + B.estimate.length + B.family.length + B.spy.length + Object.values(B.letters).reduce((a, x) => a + x.length, 0);
    body.appendChild(h(`<div class="card" style="margin-top:18px"><h2>عن هذا الإصدار</h2>
      <p class="note">بنك المحتوى: <b class="num">${fmtNum(total)}</b> سؤالًا وبطاقة بعد التنقيح، إضافة إلى ${B.charades.length} كلمة تمثيل و${B.categories.length} تصنيفًا للقنبلة.
      الأسئلة لا تتكرر حتى تنفد المجموعة. التحكيم الآلي يتجاهل التشكيل والهمزات، ويعدّ التاء المفتوحة والمربوطة والهاء في آخر الكلمة حرفًا واحدًا، ويتسامح مع خطأ إملائي بسيط.</p>
      <p class="note">اختصارات: <kbd>Esc</kbd> إغلاق النوافذ — زر ↶ يتراجع عن آخر نقطة.</p></div>`));
  };
  render();
};
window.addEventListener('hashchange', () => { const r = location.hash.slice(1); if (App.routes[r]) App.go(r); });
App.init(); App.renderScores();
App.go(App.routes[location.hash.slice(1)] && location.hash.slice(1) !== 'party' ? location.hash.slice(1) : 'home');
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
