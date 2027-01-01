// Reads one private Google Calendar link and returns only fitness class bookings. Stores and logs nothing.
const OK=/^\/calendar\/ical\/[^/?#]+\/private-[\w-]+\/basic\.ics$/;
const un=s=>s.replace(/\\n/gi,'\n').replace(/\\([,;\\])/g,'$1');
const two=n=>String(n).padStart(2,'0');
function when(v){ // wall time in South Africa
  const m=v.match(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)(Z?)$/);if(!m)return null;
  if(!m[7])return`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00+02:00`;
  const d=new Date(Date.UTC(+m[1],m[2]-1,+m[3],+m[4]+2,+m[5]));
  return`${d.getUTCFullYear()}-${two(d.getUTCMonth()+1)}-${two(d.getUTCDate())}T${two(d.getUTCHours())}:${two(d.getUTCMinutes())}:00+02:00`;
}
export function parse(ics){
  const out=[];
  for(const b of ics.replace(/\r?\n[ \t]/g,'').split('BEGIN:VEVENT').slice(1)){
    const f={};for(const l of b.split('END:VEVENT')[0].split(/\r?\n/)){const m=l.match(/^([A-Z-]+)(?:;(?:"[^"]*"|[^:"])*)?:(.*)$/);if(m&&!(m[1]in f))f[m[1]]=m[2]}
    const s=when(f.DTSTART||''),e=when(f.DTEND||''),sum=un(f.SUMMARY||''),d=un(f.DESCRIPTION||''),loc=un(f.LOCATION||'');
    if(!s||f.STATUS==='CANCELLED'||!/virginactive\.co\.za|kh[oô]ra|pilates/i.test(sum+' '+d+' '+loc))continue;
    out.push({id:(f.UID||s)+s,status:'confirmed',summary:sum,description:d,location:loc,start:{dateTime:s},end:{dateTime:e}});
  }
  return out;
}
export async function POST(req){
  const no=(c,m)=>Response.json({error:m},{status:c,headers:{'cache-control':'no-store'}});
  let u;try{u=new URL((await req.json()).url)}catch{return no(400,'bad link')}
  if(u.protocol!=='https:'||u.host!=='calendar.google.com'||u.username||!OK.test(decodeURIComponent(u.pathname)))return no(400,'bad link');
  try{
    const r=await fetch('https://calendar.google.com'+u.pathname,{redirect:'error',signal:AbortSignal.timeout(15000)});
    if(!r.ok)return no(r.status===404?404:502,'calendar unavailable');
    return Response.json({events:parse(await r.text())},{headers:{'cache-control':'no-store'}});
  }catch{return no(502,'calendar unavailable')}
}
