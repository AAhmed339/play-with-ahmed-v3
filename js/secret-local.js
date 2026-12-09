/* Local play: one device passed privately, same engine as online. */
(function(){
 const ui=markup=>{const t=document.createElement('template');t.innerHTML=markup.trim();if(t.content.childElementCount===1)return t.content.firstElementChild;const w=document.createElement('div');w.appendChild(t.content);return w;};

 const E=window.SecretGames, old=App.routes.party;
 const defs=[{id:'mafia',name:'المافيا',icon:ICONS.spy,short:'أدوار سرية · ليل ونهار وتصويت'},{id:'guess',name:'وش صورتي؟',icon:ICONS.who,short:'شوف صورة خصمك وخمّن صورتك'}];
 window.PARTY_GAMES.push(...defs);
 App.routes.party=(view,params)=>{
  const def=defs.find(d=>d.id===params.id);if(!def)return old(view,params);
  const {body}=gameShell(view,{title:def.name,icon:def.icon,back:'party'});
  let state=null,round=0,rounds=1,selected=null,revealed=false,people=[],leader=false,history={},scores={},category='random',stopped=false;
  const phases={night:'الليل: مرّروا الجهاز للاختيارات السرية',discussion:'النهار: ناقشوا معًا',vote:'التصويت السري',guess:'اسألوا بنعم أو لا',result:'نتيجة الجولة'};
  const name=id=>people.find(p=>p.id===id)?.name||'—';
  function setup(){body.innerHTML='';const box=ui(`<div class="card stage"><p class="lead">${def.id==='mafia'?'5–20 لاعبًا، والقائد خارج العدد. يمر الجهاز بين اللاعبين لعرض الدور والاختيار سرًا. اقفل البطاقة قبل تمرير الجهاز.':'طرفان: لاعبان أو فريقان. كل طرف ينظر إلى صورة خصمه فقط ثم يخفيها. الأسئلة شفهية بنعم أو لا، والتخمين مكتوب. عشر دقائق للجولة.'}</p><p class="note">على الجهاز المشترك تعتمد السرية على تمريره للشخص المقصود وعدم نظر الآخرين. للخصوصية بين الأجهزة استخدموا اللعب من الجوالات.</p><a class="btn" href="online.html">اللعب من الجوالات</a><label>${def.id==='mafia'?'أسماء اللاعبين — كل اسم في سطر':'اسم كل لاعب أو فريق — سطران فقط'}</label><textarea rows="6" aria-label="أسماء المشاركين"></textarea><label><input type="checkbox" data-leader> يوجد قائد غير مشارك يدير المراحل عند الحاجة</label><label>عدد الجولات <select data-rounds><option>1</option><option>3</option><option>5</option></select></label>${def.id==='guess'?`<label>التصنيف <select data-cat><option value="random">متنوع</option>${Object.entries(E.CATS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>`:''}<button class="btn primary big" data-start>ابدأ اللعبة</button><p role="status" data-error></p></div>`);
  $('textarea',box).value=def.id==='mafia'?'أحمد\nمحمد\nخالد\nعمر\nسعد':App.teams.slice(0,2).map(p=>p.name).join('\n');
  $('[data-start]',box).onclick=()=>{const names=$('textarea',box).value.split('\n').map(s=>s.trim().slice(0,24)).filter(Boolean);if(new Set(names).size!==names.length)return $('[data-error]',box).textContent='استخدم اسمًا مختلفًا لكل مشارك';if((def.id==='mafia'&&(names.length<5||names.length>20))||(def.id==='guess'&&names.length!==2))return $('[data-error]',box).textContent=def.id==='mafia'?'أدخل من 5 إلى 20 لاعبًا':'أدخل اسمين فقط؛ كل اسم يمثل لاعبًا أو فريقًا';
  people=names.map((name,i)=>({id:'p'+i,name,part:'p'+i}));leader=$('[data-leader]',box).checked;rounds=+$('[data-rounds]',box).value;category=$('[data-cat]',box)?.value||'random';next();};body.appendChild(box);}
 function next(){round++;selected=null;revealed=false;state=E.create(def.id,people,{category},Date.now(),Math.random,history);history=state.history||history;render();}
 function act(kind,value){if(E.action(state,selected,kind,value,state.turn)){selected=null;revealed=false;render();}else toast('لم يُقبل الاختيار. تحقق من الوقت والاختيار ثم حاول مجددًا.');}
 function render(){if(stopped)return;body.innerHTML='';const R=E.publicView(state),w=ui(`<div class="card stage"><div class="row"><h2>${phases[R.phase]}</h2><span class="pill">الجولة ${round} / ${rounds}</span><b class="num" data-clock></b></div></div>`);body.appendChild(w);
  if(R.phase==='result'){
   if(!state.awarded){state.awarded=true;const ids=def.id==='guess'?[state.winner]:people.filter(p=>state.winner==='mafia'?state.roles[p.id]==='mafia':state.roles[p.id]!=='mafia').map(p=>p.id);ids.filter(Boolean).forEach(id=>scores[id]=(scores[id]||0)+1);}
   w.appendChild(ui(`<h2>${state.winner?'الفائز: '+(def.id==='mafia'?(state.winner==='mafia'?'المافيا':'المواطنون'):esc(name(state.winner))):'انتهى الوقت دون فائز'}</h2><div>${people.map(p=>`<p>${esc(p.name)} — ${def.id==='mafia'?E.ROLES[state.roles[p.id]]:E.CARDS[state.cards[p.part]].name} · النقاط ${scores[p.id]||0}</p>`).join('')}</div>`));
   const b=ui(`<button class="btn primary">${round<rounds?'الجولة التالية':'العب مرة أخرى'}</button>`);b.onclick=()=>round<rounds?next():App.go('party',{id:def.id});w.appendChild(b);return;
  }
  if(def.id==='mafia'){w.appendChild(ui(`<p>اليوم ${R.cycle} · ${R.mafiaCount} مافيا · ${E.living(state).length} أحياء</p><p>${people.map(p=>`${esc(p.name)}${R.dead.includes(p.id)?' (خارج الجولة)':''}`).join(' · ')}</p>`));if(R.log.length)w.appendChild(ui(`<p>${R.log.slice(-2).map(x=>(x.kind==='dawn'?'الصباح':'التصويت')+': '+(x.out?esc(name(x.out))+' خرج':'لم يخرج أحد')).join('<br>')}</p>`));}
  if(R.phase==='discussion'){w.appendChild(ui('<p class="lead">ناقشوا تصرفات اللاعبين؛ سيبدأ التصويت بعد انتهاء الوقت.</p>'));}
  else if(!selected){w.appendChild(ui('<p>مرّر الجهاز إلى الشخص التالي، ثم يختار اسمه بعيدًا عن أنظار الآخرين.</p>'));people.filter(p=>!R.dead.includes(p.id)).forEach(p=>{const b=ui(`<button class="btn">${esc(p.name)}</button>`);b.onclick=()=>{selected=p.id;revealed=false;render();};w.appendChild(b);});}
  else {
   const P=E.privateView(state,selected),title=ui(`<h3>الجهاز مع ${esc(name(selected))}</h3>`);w.appendChild(title);
   const hide=ui('<button class="btn">إخفاء وتمرير الجهاز</button>');hide.onclick=()=>{selected=null;revealed=false;render();};w.appendChild(hide);
   if(!revealed){const b=ui('<button class="btn primary">أنا صاحب الاسم — اعرض بطاقتي</button>');b.onclick=()=>{revealed=true;render();};w.appendChild(b);}
   else if(def.id==='guess'){
    w.appendChild(ui(`<p>هذه صورة خصمك؛ لا تخبره باسمها</p><img src="${E.CARDS[P.opponentCard.id].image}" alt="${esc(P.opponentCard.name)}" style="width:min(100%,260px);border-radius:20px"><p>${esc(P.opponentCard.name)}</p>`));const f=ui('<form class="judge"><input maxlength="100" autocomplete="off" placeholder="خمّن صورتك أنت" aria-label="تخمين صورتي"><button class="btn primary">تخمين</button></form>');f.onsubmit=e=>{e.preventDefault();act('guess',$('input',f).value);};w.appendChild(f);if(P.attempt)w.appendChild(ui(`<p>آخر تخمين: ${esc(P.attempt.text)} — غير صحيح</p>`));
   }else {
    w.appendChild(ui(`<h2>دورك: ${E.ROLES[P.role]}</h2>${P.role==='mafia'?`<p>المافيا: ${P.allies.map(x=>esc(name(x))).join('، ')}</p>`:''}${P.intel?`<p>تحقيقك: ${esc(name(P.intel.target))} ${P.intel.mafia?'مافيا':'ليس مافيا'}</p>`:''}`));
    const vote=R.phase==='vote';if((vote&&!P.voted)||(R.phase==='night'&&P.role!=='citizen'&&!P.acted)){
     w.appendChild(ui(`<p>${vote?'اختر من تستبعده':P.role==='doctor'?'اختر من تحميه':P.role==='detective'?'اختر من تحقق معه':'اختر الضحية؛ يلزم اتفاق المافيا'}</p>`));people.filter(p=>!R.dead.includes(p.id)&&(vote?p.id!==selected&&(!R.runoff.length||R.runoff.includes(p.id)):P.role==='mafia'?!P.allies.includes(p.id):P.role==='doctor'?p.id!==P.blocked:p.id!==selected)).forEach(p=>{const b=ui(`<button class="btn">${esc(p.name)}</button>`);b.onclick=()=>act(vote?'vote':'night',p.id);w.appendChild(b);});
    }else w.appendChild(ui('<p>انتهى دورك؛ أخفِ البطاقة ومرّر الجهاز.</p>'));
   }
  }
  if(leader&&!selected){const b=ui('<button class="btn ghost">القائد: إنهاء المرحلة الحالية</button>');b.onclick=()=>confirmBox('إنهاء المهلة واعتماد الاختيارات الحالية؟',()=>{E.advance(state,Date.now(),true);render();});w.appendChild(b);}
 }
 const tick=setInterval(()=>{if(!state||stopped)return;const el=$('[data-clock]',body);if(el)el.textContent=Math.max(0,Math.ceil((state.deadline-Date.now())/1000))+' ث';if(state.phase==='result'&&round<rounds&&Date.now()>=state.deadline){next();return;}if(E.advance(state,Date.now())){selected=null;revealed=false;render();}},200);
 App.onLeave(()=>{stopped=true;clearInterval(tick);state=null;});setup();
 };
})();
