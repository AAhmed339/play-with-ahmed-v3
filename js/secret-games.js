/* Secret games: pure state machine, public/private projections. */
(function(root){
"use strict";
const CARDS = [
    [`food`, `موز`, [`موزة`, `موزه`, `banana`]],
    [`food`, `برتقال`, [`برتقالة`, `برتقاله`, `orange`]],
    [`food`, `تفاح`, [`تفاحة`, `تفاحه`, `apple`]],
    [`food`, `بطيخ`, [`بطيخة`, `حبحب`, `watermelon`]],
    [`food`, `برجر`, [`همبرجر`, `هامبرغر`, `برغر`, `burger`]],
    [`food`, `بيتزا`, [`pizza`]],
    [`objects`, `مفتاح`, [`key`]],
    [`objects`, `ساعة`, [`ساعة يد`, `watch`]],
    [
      `objects`,
      `نظارة شمسية`,
      [`نظارة`, `نظارات`, `نظارات شمسية`, `sunglasses`],
    ],
    [`objects`, `مظلة`, [`شمسية`, `umbrella`]],
    [`objects`, `حقيبة ظهر`, [`حقيبة`, `شنطة`, `شنطة ظهر`, `backpack`]],
    [`objects`, `دراجة`, [`دراجة هوائية`, `سيكل`, `بسكليت`, `bicycle`]],
    [
      `players`,
      `ليونيل ميسي`,
      [`ميسي`, `ميسى`, `ليونيل ميسى`, `messi`, `lionel messi`],
    ],
    [
      `players`,
      `كريستيانو رونالدو`,
      [`رونالدو`, `كريستيانو`, `cristiano ronaldo`, `ronaldo`],
    ],
    [`players`, `محمد صلاح`, [`صلاح`, `mohamed salah`, `salah`]],
    [`players`, `نيمار`, [`نيمار جونيور`, `neymar`]],
    [`players`, `كيليان مبابي`, [`مبابي`, `امبابي`, `كيليان امبابي`, `mbappe`]],
    [`players`, `كريم بنزيما`, [`بنزيما`, `بنزيمة`, `كريم بنزيمة`, `benzema`]],
    [`cities`, `باريس`, [`paris`]],
    [`cities`, `لندن`, [`london`]],
    [`cities`, `دبي`, [`dubai`]],
    [`cities`, `القاهرة`, [`قاهرة`, `cairo`]],
    [`cities`, `الرياض`, [`رياض`, `riyadh`]],
    [`cities`, `إسطنبول`, [`اسطنبول`, `استانبول`, `istanbul`]],
  ].map(([category,name,aliases],id)=>({id,category,name,aliases,image:(root.SECRET_ART||[])[id]||`assets/guess-images/card-${id}.webp`}));
const CATS={food:'أكلات وفواكه',objects:'أشياء',players:'لاعبو كرة قدم',cities:'مدن'};
const ROLES={mafia:'مافيا',doctor:'طبيب',detective:'محقق',citizen:'مواطن'};
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[\u064B-\u065F\u0670ـ]/g,'').replace(/[^\p{L}\p{N}]/gu,'').replace(/^ال/,'');
const list=x=>Array.isArray(x)?x:Object.values(x||{});
const mix=(a,rng)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const living=s=>s.people.filter(p=>!list(s.dead).includes(p.id));
const alive=(s,id)=>living(s).some(p=>p.id===id);
function phase(s,p,now,ms=60000){s.phase=p;s.turn++;s.deadline=now+ms;s.actions={};s.votes={};}
function finish(s,winner,now){s.phase='result';s.winner=winner;s.deadline=now+8000;s.turn++;}
function victory(s,now){const a=living(s),m=a.filter(p=>s.roles[p.id]==='mafia').length;if(!m){finish(s,'citizen',now);return true;}if(m>=a.length-m){finish(s,'mafia',now);return true;}return false;}
function nextNight(s,now){s.cycle++;s.runoff=[];s.tied=false;phase(s,'night',now);}
function dawn(s,now){const a=living(s),votes=a.filter(p=>s.roles[p.id]==='mafia').map(p=>(s.actions||{})[p.id]).filter(Boolean),kill=votes.length===a.filter(p=>s.roles[p.id]==='mafia').length&&new Set(votes).size===1?votes[0]:null;
 const doctor=a.find(p=>s.roles[p.id]==='doctor'),protect=doctor?(s.actions||{})[doctor.id]:null;s.lastProtected=protect||null;
 s.dead=list(s.dead);if(kill&&kill!==protect)s.dead.push(kill);
 s.log=list(s.log);s.log.push({cycle:s.cycle,kind:'dawn',out:kill&&kill!==protect?kill:null});
 if(!victory(s,now))phase(s,'discussion',now,60000);
}
function tally(s,now){const counts={};Object.values(s.votes||{}).forEach(id=>counts[id]=(counts[id]||0)+1);const top=Math.max(0,...Object.values(counts)),tied=Object.keys(counts).filter(id=>counts[id]===top);
 if(tied.length>1&&!s.tied){s.runoff=tied;s.tied=true;phase(s,'vote',now);return;}
 const out=tied.length===1?tied[0]:null;s.dead=list(s.dead);if(out)s.dead.push(out);s.log=list(s.log);s.log.push({cycle:s.cycle,kind:'vote',out});if(!victory(s,now))nextNight(s,now);
}
function create(id,people,cfg={},now=Date.now(),rng=Math.random,history={}){
 if(!Array.isArray(people)||new Set(people.map(p=>p.id)).size!==people.length)throw Error('قائمة اللاعبين غير صحيحة');
 if(people.length>20)throw Error('الحد الأعلى 20 لاعبًا');
 const s={id,people:people.map(p=>({id:p.id,name:p.name,part:p.part})),turn:1,phase:'',deadline:0,cycle:1,dead:[],log:[],winner:null,awarded:false};
 if(id==='mafia'){
  if(people.length<5)throw Error('المافيا تحتاج 5–20 لاعبًا؛ القائد خارج العدد');
  const n=people.length<8?1:people.length<12?2:3,roles=mix([...Array(n).fill('mafia'),'doctor','detective',...Array(people.length-n-2).fill('citizen')],rng);
  s.roles=Object.fromEntries(people.map((p,i)=>[p.id,roles[i]]));s.intel={};s.actions={};s.votes={};s.phase='night';s.deadline=now+60000;s.mafiaCount=n;s.runoff=[];s.lastProtected=null;
 }else if(id==='guess'){
  const sides=[...new Set(people.map(p=>p.part))];if(sides.length!==2||people.length<2)throw Error('وش صورتي؟ تحتاج طرفين فقط: لاعبين أو فريقين');
  let cat=cfg.category||'random';history.categories=list(history.categories);history.used=history.used||{};
  if(cat==='random'){if(history.categories.length>=4)history.categories=[];cat=mix(Object.keys(CATS).filter(k=>!history.categories.includes(k)),rng)[0];history.categories.push(cat);}
  if(!CATS[cat])throw Error('تصنيف غير صحيح');let used=list(history.used[cat]),pool=CARDS.filter(c=>c.category===cat&&!used.includes(c.id));if(pool.length<2){used=[];pool=CARDS.filter(c=>c.category===cat);}
  const chosen=mix(pool,rng).slice(0,2);history.used[cat]=[...used,...chosen.map(c=>c.id)];s.cards=Object.fromEntries(sides.map((p,i)=>[p,chosen[i].id]));s.category=cat;s.phase='guess';s.deadline=now+600000;s.attempts={};s.last={};s.history=history;
 }else throw Error('لعبة غير معروفة');return s;
}
function action(s,id,type,value,turn,now=Date.now()){
 if(turn!==s.turn||!s.people.some(p=>p.id===id)||now>=s.deadline||s.phase==='result')return false;
 if(s.id==='guess'){
  if(type!=='guess'||typeof value!=='string'||!value.trim()||value.length>100||now-((s.last||{})[id]??-Infinity)<2000)return false;
  s.last=s.last||{};s.last[id]=now;s.attempts=s.attempts||{};const p=s.people.find(p=>p.id===id),card=CARDS[s.cards[p.part]],ok=[card.name,...card.aliases].some(a=>norm(a)===norm(value));s.attempts[id]={text:value.trim(),ok};if(ok)finish(s,p.part,now);return true;
 }
 if(!alive(s,id)||!alive(s,value))return false;
 if(s.phase==='night'&&type==='night'){
  s.actions=s.actions||{};if(s.actions[id])return false;const role=s.roles[id];
  if(role==='citizen'||(role==='mafia'&&s.roles[value]==='mafia')||(role==='detective'&&id===value)||(role==='doctor'&&s.lastProtected===value))return false;
  s.actions[id]=value;if(role==='detective'){s.intel=s.intel||{};s.intel[id]={target:value,mafia:s.roles[value]==='mafia',cycle:s.cycle};}
  const active=living(s).filter(p=>s.roles[p.id]!=='citizen');if(active.every(p=>s.actions[p.id]))dawn(s,now);return true;
 }
 if(s.phase==='vote'&&type==='vote'&&id!==value){s.votes=s.votes||{};if(s.votes[id]||(list(s.runoff).length&&!list(s.runoff).includes(value)))return false;s.votes[id]=value;if(living(s).every(p=>s.votes[p.id]))tally(s,now);return true;}
 return false;
}
function advance(s,now=Date.now(),force=false){if(!force&&now<s.deadline)return false;if(s.phase==='result')return false;if(s.id==='guess'){finish(s,null,now);return true;}if(s.phase==='night')dawn(s,now);else if(s.phase==='discussion')phase(s,'vote',now);else if(s.phase==='vote')tally(s,now);return true;}
function publicView(s){const r={id:s.id,turn:s.turn,phase:s.phase,deadline:s.deadline,cycle:s.cycle,people:s.people,dead:list(s.dead),log:list(s.log),winner:s.winner,category:s.category||'',mafiaCount:s.mafiaCount||0,runoff:list(s.runoff)};
 if(s.phase==='vote')r.voted=Object.keys(s.votes||{});if(s.phase==='result'){if(s.id==='mafia')r.roles=s.roles;else r.cards=s.cards;}return r;}
function privateView(s,id){const p=s.people.find(p=>p.id===id);if(!p)return null;const base={turn:s.turn};if(s.id==='guess'){const other=s.people.find(x=>x.part!==p.part);return {...base,opponentCard:{id:CARDS[s.cards[other.part]].id,name:CARDS[s.cards[other.part]].name},attempt:(s.attempts||{})[id]||null};}
 const role=s.roles[id];return {...base,role,allies:role==='mafia'?s.people.filter(p=>s.roles[p.id]==='mafia').map(p=>p.id):[],intel:(s.intel||{})[id]||null,acted:!!((s.actions||{})[id]),voted:!!((s.votes||{})[id]),blocked:role==='doctor'?s.lastProtected:null};}
root.SecretGames={create,action,advance,publicView,privateView,CARDS,CATS,ROLES,living,norm};
})(typeof window==='undefined'?globalThis:window);
