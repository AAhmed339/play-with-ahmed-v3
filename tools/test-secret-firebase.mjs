// Explicit live integration test. Only creates its own random v3rooms room; no rules changes.
// Run: PWA3_LIVE_TEST=1 node tools/test-secret-firebase.mjs
import assert from 'node:assert/strict';
import {FIREBASE_CONFIG as C} from '../js/net.js';
await import('../js/secret-games.js');
if(process.env.PWA3_LIVE_TEST!=='1')throw Error('Set PWA3_LIVE_TEST=1 to run live test');
const headers={'Content-Type':'application/json','Referer':'https://aahmed339.github.io/play-with-ahmed-v3/'};
const auths=[];let room='',owner=null;
async function identity(action,body){const r=await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${action}?key=${C.apiKey}`,{method:'POST',headers,body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw Error(d.error?.message||r.status);return d;}
async function auth(){const a=await identity('signUp',{returnSecureToken:true});auths.push(a);return a;}
async function req(a,path,method='GET',body){const r=await fetch(`${C.databaseURL}/v3rooms/${room}/${path}.json?auth=${encodeURIComponent(a.idToken)}`,{method,headers,...(body!==undefined?{body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json()};}
async function put(path,data){const r=await req(owner,path,'PUT',data);assert.equal(r.status,200,path+': '+JSON.stringify(r.data));}
try{
 owner=await auth();
 for(let i=0;i<5;i++){const candidate=String(10000+Math.floor(Math.random()*90000));room=candidate;const r=await req(owner,'meta','PUT',{owner:owner.localId,createdAt:{'.sv':'timestamp'},leader:''});if(r.status===200)break;room='';}
 assert(room,'room creation');const clients=[];for(let i=0;i<20;i++)clients.push(await auth());
 const people=clients.map((a,i)=>({id:a.localId,name:'اختبار '+(i+1),part:a.localId}));
 for(let i=0;i<clients.length;i++){const r=await req(clients[i],'players/'+clients[i].localId,'PUT',{name:people[i].name,team:0,on:true,at:{'.sv':'timestamp'}});assert.equal(r.status,200);}
 let s=SecretGames.create('mafia',people,{},Date.now());await put('secret',{hidden:s});await put('state',{view:'game',G:{id:'mafia',R:SecretGames.publicView(s)}});
 for(const p of people)await put('priv/'+p.id,SecretGames.privateView(s,p.id));
 for(const [i,a] of clients.entries()){assert.equal((await req(a,'priv/'+a.localId)).data.role,s.roles[a.localId]);assert.equal((await req(a,'priv/'+clients[(i+1)%20].localId)).status,401);}
 assert.equal((await req(clients[0],'secret')).status,401);assert.equal((await req(clients[0],'state','PUT',{})).status,401);assert.equal((await req(clients[0],'priv/'+clients[0].localId,'PUT',{role:'mafia'})).status,401);assert(!(await req(clients[0],'state')).data.G.R.roles);
 const mafia=people.filter(p=>s.roles[p.id]==='mafia');assert.equal(mafia.length,3);
 // Resolve a real written vote inbox from all 20 authenticated identities.
 SecretGames.advance(s,s.deadline,true);SecretGames.advance(s,s.deadline,true);const now=s.deadline-1;
 for(const a of clients){const target=a.localId===mafia[0].id?people.find(p=>p.id!==a.localId).id:mafia[0].id;const r=await req(a,'inbox','POST',{by:a.localId,type:'secretAction',at:{'.sv':'timestamp'},turn:s.turn,kind:'vote',value:target});assert.equal(r.status,200);}
 const inbox=(await req(owner,'inbox')).data;for(const m of Object.values(inbox))SecretGames.action(s,m.by,m.kind,m.value,m.turn,now);assert(s.dead.includes(mafia[0].id));await put('secret',{hidden:s});await put('state',{view:'game',G:{id:'mafia',R:SecretGames.publicView(s)}});assert((await req(clients[1],'state')).data.G.R.dead.includes(mafia[0].id));
 // Guess: only opponent assignment to each phone, accepted alias, final public result.
 s=SecretGames.create('guess',people.slice(0,2),{category:'food'},Date.now());await put('secret',{hidden:s});for(const p of people.slice(0,2))await put('priv/'+p.id,SecretGames.privateView(s,p.id));await put('state',{G:{id:'guess',R:SecretGames.publicView(s)}});
 const p0=(await req(clients[0],'priv/'+clients[0].localId)).data;assert.equal(p0.opponentCard.id,s.cards[clients[1].localId]);assert(!(await req(clients[0],'state')).data.G.R.cards);
 const card=SecretGames.CARDS[s.cards[clients[0].localId]];assert(SecretGames.action(s,clients[0].localId,'guess',card.aliases[0],s.turn,Date.now()));await put('state',{G:{id:'guess',R:SecretGames.publicView(s)}});assert.equal((await req(clients[1],'state')).data.G.R.winner,clients[0].localId);
 console.log('PASS Firebase: 20 players, private roles, cross-player read denial, write denial, real inbox votes, private pictures, accepted alias, synced result');
}finally{
 if(room&&owner){const r=await fetch(`${C.databaseURL}/v3rooms/${room}.json?auth=${encodeURIComponent(owner.idToken)}`,{method:'DELETE'});console.log('Test room cleanup:',r.status);}
 for(const a of auths)try{await identity('delete',{idToken:a.idToken});}catch{};
}
