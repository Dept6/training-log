// Passes one person's own Oura sign-in to Oura and returns a trimmed copy of their data. Stores and logs nothing.
const B='https://api.ouraring.com/v2/usercollection/',D=/^\d{4}-\d\d-\d\d$/;
export async function POST(req){
  const no=(c,m)=>Response.json({error:m},{status:c,headers:{'cache-control':'no-store'}});
  let q;try{q=await req.json()}catch{return no(400,'bad request')}
  const{token,start,end}=q||{};
  if(!/^[\w.~+/=-]{10,4096}$/.test(token||'')||!D.test(start||'')||!D.test(end||''))return no(400,'bad request');
  const get=async p=>{let out=[],next='';
    for(let i=0;i<5;i++){
      const r=await fetch(`${B}${p}?start_date=${start}&end_date=${end}${next?'&next_token='+encodeURIComponent(next):''}`,{headers:{authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(12000)});
      if(!r.ok)throw r.status;
      const j=await r.json();out.push(...(j.data||[]));next=j.next_token;if(!next)break}
    return out};
  const P=['daily_readiness','daily_sleep','sleep','daily_activity','workout'],R=await Promise.allSettled(P.map(get));
  const bad=R.filter(x=>x.status==='rejected').map(x=>x.reason);
  if(bad.includes(401))return no(401,'sign in again');
  if(bad.length===P.length)return no(bad.every(x=>x===403)?403:502,'no data');
  const[re,ds,sl,ac,wo]=R.map(x=>x.value||[]),M={},at=d=>M[d]||(M[d]={d});
  for(const x of re)Object.assign(at(x.day),{r:x.score,t:x.temperature_deviation});
  for(const x of ds)at(x.day).s=x.score;
  for(const x of sl){if(x.type!=='long_sleep')continue;const o=at(x.day);if((o.sl||0)>x.total_sleep_duration)continue;Object.assign(o,{sl:x.total_sleep_duration,hrv:x.average_hrv,rhr:x.lowest_heart_rate,bt:String(x.bedtime_start||'').slice(11,16)})}
  for(const x of ac)at(x.day).st=x.steps;
  return Response.json({days:Object.values(M).sort((a,b)=>a.d<b.d?-1:1),work:wo.map(x=>({id:x.id,d:x.day,a:x.activity,m:x.distance||0,mins:Math.round((new Date(x.end_datetime)-new Date(x.start_datetime))/6e4)||0})),partial:bad.length>0},{headers:{'cache-control':'no-store'}});
}
