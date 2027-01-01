// Stands in for Claude's storage and calendar when the app runs on its own. Everything stays on this phone.
(()=>{
const K='tl2',L=[];let D={};
try{D=JSON.parse(localStorage.getItem(K))||{}}catch{}
const save=()=>{localStorage.setItem(K,JSON.stringify(D));L.forEach(f=>f())};
const snap=(id,v)=>({id,exists:v!==undefined,data:()=>v===undefined?undefined:JSON.parse(JSON.stringify(v)),metadata:{fromCache:false}});
const on=f=>{L.push(f);setTimeout(f);return()=>L.splice(L.indexOf(f),1)};
const db={
 doc:p=>({async set(v){const o=D[p];D[p]=v;try{save()}catch(e){D[p]=o;throw e}},async delete(){delete D[p];save()},onSnapshot:f=>on(()=>f(snap(p.split('/')[1],D[p])))}),
 collection:c=>({onSnapshot:f=>on(()=>f({docs:Object.keys(D).filter(k=>k.startsWith(c+'/')).map(k=>snap(k.slice(c.length+1),D[k]))}))})
};
const link=()=>{try{return localStorage.getItem('tl2.cal')||''}catch{return''}};
let hit=null;
async function feed(u){
 let r;try{r=await fetch('/api/cal',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({url:u})})}catch{throw new Error('You\'re offline. Try again when you have signal.')}
 if(!r.ok)throw new Error(r.status===400||r.status===404?'Google didn\'t accept that link. Copy the secret address again.':'The calendar didn\'t answer. Try again in a moment.');
 return(await r.json()).events;
}
const get=()=>{if(!hit||Date.now()-hit.t>60000)hit={t:Date.now(),p:feed(link())};hit.p.catch(()=>{hit=null});return hit.p};
const mcp={watchTool(s,t,i,h){
 const go=()=>{if(!link())return h({type:'error',error:{code:'server_not_connected'}});
  get().then(ev=>h({type:'data',result:{payload:{events:ev.filter(e=>e.start.dateTime>=i.startTime&&e.start.dateTime<i.endTime)}}}),()=>h({type:'error',error:{code:'offline'}}))};
 setTimeout(go);const id=setInterval(()=>{if(!document.hidden)go()},300000),v=()=>{if(!document.hidden)go()};document.addEventListener('visibilitychange',v);
 return()=>{clearInterval(id);document.removeEventListener('visibilitychange',v)}}};
// Oura: the sign-in and the readings stay on this phone. They are never part of "Copy my data".
const ls={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){localStorage.setItem(k,JSON.stringify(v))},del(k){localStorage.removeItem(k)}};
const oura={msg:'',stray:'',
 home:()=>location.origin+'/',
 cid:()=>ls.get('tl2.oura')?.cid||'',
 state(){const o=ls.get('tl2.oura');return!o?.token?'off':o.bad||o.exp<Date.now()?'expired':'on'},
 until:()=>ls.get('tl2.oura')?.exp||0,
 begin(cid){const st=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');ls.set('tl2.oura',{...ls.get('tl2.oura'),cid,st});
  location.href='https://cloud.ouraring.com/oauth/authorize?'+new URLSearchParams({response_type:'token',client_id:cid,redirect_uri:oura.home(),scope:'daily workout',state:st})},
 accept(text){const q=new URLSearchParams(String(text).trim().replace(/^[^#?]*[#?]/,'')),o=ls.get('tl2.oura'),t=q.get('access_token');
  if(!t||!o?.st||q.get('state')!==o.st)return false;ls.set('tl2.oura',{cid:o.cid,token:t,exp:Date.now()+(+q.get('expires_in')||2592000)*1000});ls.del('tl2.ourad');return true},
 cached:()=>ls.get('tl2.ourad'),
 async load(force){const o=ls.get('tl2.oura'),c=ls.get('tl2.ourad');if(oura.state()!=='on')return c;if(!force&&c&&Date.now()-c.at<18e5)return c;
  const f=n=>{const d=new Date();d.setDate(d.getDate()+n);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
  let r;try{r=await fetch('/api/oura',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:o.token,start:f(-60),end:f(1)})})}catch{throw new Error('You\'re offline. Showing your last readings.')}
  if(r.status===401){ls.set('tl2.oura',{...o,bad:true});throw new Error('Your Oura sign-in has ended. Connect again.')}
  if(r.status===403)throw new Error('Oura didn\'t share any data. Check that your membership is active and that you allowed access.');
  if(!r.ok)throw new Error('Oura didn\'t answer. Try again in a few minutes.');
  const d={...await r.json(),at:Date.now()};if(ls.get('tl2.oura')?.token===o.token)ls.set('tl2.ourad',d);return d},
 off(){ls.del('tl2.oura');ls.del('tl2.ourad')}};
// coming back from Oura's sign-in page
{const back=/[#&]access_token=/.test(location.hash),no=/[?#&]error=/.test(location.search+location.hash);
 if(back||no){const h=location.hash;if(no)oura.msg='Oura wasn\'t connected. Try again when you\'re ready.';else if(!oura.accept(h))oura.stray=h;history.replaceState(null,'','/#body')}}
window.TL_LOCAL={oura,cal:link,async connect(u){const ev=await feed(u);localStorage.setItem('tl2.cal',u);hit={t:Date.now(),p:Promise.resolve(ev)}},disconnect(){localStorage.removeItem('tl2.cal');hit=null}};
window.claude={use:async n=>({db,mcp})[n]||null};
navigator.storage?.persist?.().catch?.(()=>{});
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
})();
