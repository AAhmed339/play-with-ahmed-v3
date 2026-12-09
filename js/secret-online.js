const ui=markup=>{const t=document.createElement('template');t.innerHTML=markup.trim();if(t.content.childElementCount===1)return t.content.firstElementChild;const w=document.createElement('div');w.appendChild(t.content);return w;};
/* Online adapters: only filtered projections leave the controller. */
const E=()=>window.SecretGames;
const phases={night:'الليل — اختيارات سرية',discussion:'النهار — ناقشوا معًا',vote:'التصويت',guess:'اسألوا بنعم أو لا',result:'نتيجة الجولة'};
const array=x=>Array.isArray(x)?x:Object.values(x||{});
export function secretScreen(V){const G=V.G,R=G.R,w=ui('<div class="stage gstage"></div>');
 w.appendChild(ui(`<div class="ghead"><h2>${G.id==='mafia'?'🎭 المافيا':'🖼 وش صورتي؟'}</h2><span class="tleft num" data-deadline="${R.deadline}"></span></div><h3>${phases[R.phase]}</h3>`));
 if(R.id==='mafia')w.appendChild(ui(`<p>اليوم ${R.cycle} · ${R.mafiaCount} مافيا · ${array(R.people).length-array(R.dead).length} أحياء</p><div class="donechips">${array(R.people).map(p=>`<span class="pill">${esc(p.name)} ${array(R.dead).includes(p.id)?'— خارج اللعب':array(R.voted).includes(p.id)?'✓':''}</span>`).join('')}</div><p class="note">${R.phase==='night'?'كل لاعب يفتح دوره سرًا في جواله. بقية اللاعبين ينتظرون نهاية الليل.':R.phase==='vote'?'اختيار واحد لكل لاعب حي، ولا يمكن التصويت لنفسك. التعادل يعيد التصويت مرة واحدة.':'ناقشوا قبل التصويت. الأدوار لا تظهر على الشاشة المشتركة.'}</p>`));
 else w.appendChild(ui(`<p>التصنيف: ${E().CATS[R.category]} · عشر دقائق</p><p class="lead">ترى صورة خصمك فقط. اسأله عن صورتك بنعم أو لا ثم اكتب تخمينك. أول إجابة صحيحة تفوز.</p>`));
 const log=array(R.log).slice(-3);if(log.length)w.appendChild(ui(`<p>${log.map(x=>`${x.kind==='dawn'?'الصباح':'التصويت'}: ${x.out?esc(V.nameOf(x.out))+' خرج':'لم يخرج أحد'}`).join('<br>')}</p>`));
 if(R.phase==='result'){
  const winner=R.winner?(R.id==='mafia'?(R.winner==='mafia'?'المافيا':'المواطنون'):V.partById(R.winner).name):'انتهى الوقت دون فائز';
  w.appendChild(ui(`<div class="verdict ok">${R.winner?'الفائز: ':''}${esc(winner)}</div>`));
  if(R.roles)w.appendChild(ui(`<div>${array(R.people).map(p=>`<p>${esc(p.name)}: ${E().ROLES[R.roles[p.id]]}</p>`).join('')}</div>`));
 }
 if(V.secret?.hidden&&V.control){const b=ui('<button class="btn">عرض أسرار الجولة للقائد</button>');b.onclick=()=>{b.replaceWith(ui(`<div class="secret">${array(R.people).map(p=>`<p>${esc(p.name)}: ${R.id==='mafia'?E().ROLES[V.secret.hidden.roles[p.id]]:esc(E().CARDS[V.secret.hidden.cards[p.part]].name)}</p>`).join('')}</div>`));};w.appendChild(b);}
 return w;
}
export function secretMine(V){const R=V.G.R,P=V.priv,w=ui('<div class="mine"></div>');if(!P||P.turn!==R.turn||R.phase==='result')return w;
 if(R.id==='guess'){
  const card=P.opponentCard;w.appendChild(ui(`<p>هذه صورة خصمك — لا تخبره باسمها!</p><img src="${E().CARDS[card.id].image}" alt="${esc(card.name)}" style="width:min(100%,260px);border-radius:20px"><p>${esc(card.name)}</p>`));
  const f=ui('<form class="judge"><input data-keep="secret-guess" maxlength="100" autocomplete="off" aria-label="تخمين صورتي" placeholder="ما الصورة التي معك؟"><button class="btn primary">تخمين</button></form>');f.onsubmit=e=>{e.preventDefault();const t=$('input',f).value.trim();if(t){V.send('secretAction',{qid:V.G.qid,turn:R.turn,kind:'guess',value:t});$('button',f).disabled=true;setTimeout(()=>{$('button',f).disabled=false;},2100);}};w.appendChild(f);
  if(P.attempt)w.appendChild(ui(`<p>${esc(P.attempt.text)}: ${P.attempt.ok?'صحيح':'ليست صورتك؛ حاول مجددًا'}</p>`));return w;
 }
 if(array(R.dead).includes(V.me)){w.appendChild(ui('<p>أنت خارج الجولة؛ تابع حتى إعلان النتيجة.</p>'));return w;}
 const reveal=ui('<button class="btn">اضغط لعرض دورك سرًا</button>'),box=ui('<div hidden></div>');reveal.onclick=()=>{box.hidden=!box.hidden;reveal.textContent=box.hidden?'اضغط لعرض دورك سرًا':'إخفاء دوري';};w.appendChild(reveal);w.appendChild(box);
 box.appendChild(ui(`<h2>${E().ROLES[P.role]}</h2>${P.role==='mafia'?`<p>زملاؤك: ${array(P.allies).filter(id=>id!==V.me).map(id=>esc(V.nameOf(id))).join('، ')||'لا يوجد'}</p>`:''}${P.intel?`<p>نتيجة التحقيق: ${esc(V.nameOf(P.intel.target))} ${P.intel.mafia?'مافيا':'ليس مافيا'}</p>`:''}`));
 const night=R.phase==='night',vote=R.phase==='vote',target=night?box:w;
 if((night&&P.role!=='citizen'&&!P.acted)||(vote&&!P.voted)){
  target.appendChild(ui(`<p>${vote?'صوّت لإخراج لاعب':P.role==='doctor'?'اختر من تحميه؛ لا تكرر حماية الليلة الماضية':P.role==='detective'?'اختر من تحقق معه':'اختر الضحية؛ يجب اتفاق المافيا على نفس اللاعب'}</p>`));
  array(R.people).filter(p=>!array(R.dead).includes(p.id)&&(vote?p.id!==V.me&&(!array(R.runoff).length||array(R.runoff).includes(p.id)):P.role==='mafia'?!array(P.allies).includes(p.id):P.role==='doctor'?p.id!==P.blocked:p.id!==V.me)).forEach(p=>{const b=ui(`<button class="btn">${esc(p.name)}</button>`);b.onclick=()=>{V.send('secretAction',{qid:V.G.qid,turn:R.turn,kind:vote?'vote':'night',value:p.id});target.querySelectorAll('button').forEach(x=>x.disabled=true);};target.appendChild(b);});
 }else if(night||vote)target.appendChild(ui('<p>بانتظار بقية اللاعبين أو انتهاء المهلة.</p>'));
 return w;
}
function publish(X){const s=X.sec.hidden,G=X.S.G;G.R=E().publicView(s);G.deadline=s.deadline;
 if(s.phase==='result'&&!s.awarded){s.awarded=true;const winners=s.id==='guess'?[s.winner]:[...new Set(s.people.filter(p=>s.winner==='mafia'?s.roles[p.id]==='mafia':s.roles[p.id]!=='mafia').map(p=>p.part))];winners.filter(Boolean).forEach(p=>X.award(p,1));}
 X.saveSec();s.people.forEach(p=>X.priv(p.id,E().privateView(s,p.id)));X.commit();
 X.timer('secretPhase',Math.max(0,s.deadline-X.now())+50,()=>{if(X.S.G?.qid!==G.qid)return;if(s.phase==='result'){if(G.n>=G.cfg.rounds){G.phase='end';G.deadline=0;X.clearPriv();X.commit();}else SECRET_ONLINE[s.id].next(X);}else{E().advance(s,X.now());publish(X);}});
}
const fields=id=>[...(id==='guess'?[{k:'category',label:'التصنيف',def:'random',opts:[['random','متنوع'],...Object.entries(E().CATS)]}]:[]),{k:'rounds',label:'عدد الجولات',def:1,opts:[[1,'1'],[3,'3'],[5,'5']]}];
function game(id,name,min){return {id,name,min,icon:id==='mafia'?'spy':'who',short:id==='mafia'?'أدوار سرية وتصويت آلي':'صورتك يراها خصمك فقط',rules:id==='mafia'?'5–20 لاعبًا دون القائد. أدوار سرية: مافيا وطبيب ومحقق ومواطنون. الليل والنقاش والتصويت تلقائيًا؛ مهلة كل مرحلة دقيقة.':'طرفان فقط: لاعبان أو فريقان. صور من التصنيف نفسه، عشر دقائق وأسئلة شفهية بنعم أو لا. اكتب اسم صورتك؛ أول تخمين صحيح يفوز.',fields:()=>fields(id),
 start(X,cfg){X.clearTimers();X.clearPriv();X.S.G={id,cfg:{...cfg,rounds:[1,3,5].includes(+cfg.rounds)?+cfg.rounds:1},gain:{},n:0,phase:'play'};X.S.view='game';X.sec={history:{}};this.next(X);},
 next(X){const G=X.S.G,history=X.sec.hidden?.history||X.sec.history||{};const people=X.eligible().map(id=>({id,name:X.nameOf(id),part:X.partOf(id)}));if(people.length<min||people.length>20||(id==='guess'&&new Set(people.map(p=>p.part)).size!==2)){G.phase='end';X.clearTimers();X.clearPriv();X.commit();return;}G.n++;G.qid=crypto.randomUUID();X.sec={hidden:E().create(id,people,G.cfg,X.now(),Math.random,history)};publish(X);},
 msg(X,m){const G=X.S.G;if(!X.eligible().includes(m.by)||G.phase!=='play'||m.type!=='secretAction'||m.qid!==G.qid)return;const s=X.sec.hidden;if(s&&E().action(s,m.by,m.kind,m.value,m.turn,X.now()))publish(X);},
 cmd(X,t){if(t==='advance'&&X.leaderOn()&&X.sec.hidden&&E().advance(X.sec.hidden,X.now(),true))publish(X);},
 resume(X){if(X.sec.hidden&&X.S.G.phase==='play')publish(X);},
 onDeadline(){},screen:secretScreen,mine:secretMine,ctrl(V){return V.secret&&V.G.R?.phase!=='result'?[['إنهاء المرحلة الحالية','ghost','advance']]:[];}
};}
export const SECRET_ONLINE={mafia:game('mafia','المافيا',5),guess:game('guess','وش صورتي؟',2)};
