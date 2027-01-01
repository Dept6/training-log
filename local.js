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
window.TL_LOCAL={cal:link,async connect(u){const ev=await feed(u);localStorage.setItem('tl2.cal',u);hit={t:Date.now(),p:Promise.resolve(ev)}},disconnect(){localStorage.removeItem('tl2.cal');hit=null}};
window.claude={use:async n=>({db,mcp})[n]||null};
navigator.storage?.persist?.().catch?.(()=>{});
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
})();
