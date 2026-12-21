// Parkster auto-parking event endpoint
// Events stored in ONE KV key ("events") so polling /events is a single
// KV read (free tier: 100k reads/day) instead of a list op (1k/day).
// GET  /ping?k=TOKEN&type=arrive|depart&lat=&lng=&alt=&ssid=&street=&src=
// POST /event {type,lat,lng,address,ts} (Bearer)   GET /events (Bearer)
// POST /ack {id} (Bearer)                          GET /health
// v3.1: arrive samples from src=location-v3 (seq 0..5, 3s apart) are held in
// KV key "pending_arrive" and emitted as ONE arrive event with the car
// position backtracked 20m against the walking direction (disconnect happens
// 10-20m from the car, plus the Shortcut's 5s SSID-settle delay). Without
// this, the 30s poller can act on seq 0 alone and dedupe the rest away.
// If seq 5 never arrives, /events flushes the pending samples after 30s.
// v3.2: each sample also carries elev (Actions Get Elevation, barometer m)
// and pressure (hPa). On flush, ground elevation at the backtracked point is
// fetched from Open-Meteo (centre + 50/100/200m x 8 directions, one call).
// |phoneElev-ground| > 8m => likely inside/underground/hillside garage;
// within 5m => roadside; spread>15m (steep terrain) lowers confidence.
// v3.7: numeric params parsed tolerantly (Measurement text like
// "33,5 m" / "1 009,5 hPa" from older Shortcuts), warmup pings ignored.
// samplePoints: aggregated arrive events retain every raw sample
// (seq/lat/lng/alt/elev/pressure/address/ssid/received) for troubleshooting;
// pending_arrive is deleted on flush, so without this seq 1..5 are lost.
function parseNum(v){
  if(v==null) return null;
  if(typeof v==="number") return v;
  const t=String(v).replace(/\u2212/g,"-").replace(/[^0-9,.\-]/g,"").replace(",",".");
  const n=parseFloat(t); return Number.isFinite(n)?n:null;
}
async function load(env){ const v=await env.EVENTS.get("events"); return v?JSON.parse(v):[]; }
async function save(env,events){ const cutoff=Date.now()-7*86400000; // keep 7d for troubleshooting
  const kept=events.filter(e=>Date.parse(e.received)>cutoff).slice(-100);
  await env.EVENTS.put("events",JSON.stringify(kept)); }

function backtrack(samples, backMeters=20){
  const s=samples.filter(x=>x.lat&&x.lng).sort((a,b)=>(a.seq??0)-(b.seq??0));
  if(!s.length) return null;
  if(s.length===1) return {...s[0],method:"single",backMeters:0,samples:1};
  const R=6371000, lat0=s[0].lat*Math.PI/180;
  const xy=s.map(p=>({x:(p.lng-s[0].lng)*Math.PI/180*R*Math.cos(lat0),y:(p.lat-s[0].lat)*Math.PI/180*R,t:p.seq??0}));
  const n=xy.length, mt=xy.reduce((a,p)=>a+p.t,0)/n, mx=xy.reduce((a,p)=>a+p.x,0)/n, my=xy.reduce((a,p)=>a+p.y,0)/n;
  let den=0,vx=0,vy=0; for(const p of xy){den+=(p.t-mt)**2;vx+=(p.t-mt)*(p.x-mx);vy+=(p.t-mt)*(p.y-my);}
  if(den){vx/=den;vy/=den;}
  const speed=Math.hypot(vx,vy);
  if(speed<0.5) return {lat:s[0].lat,lng:s[0].lng,alt:s[0].alt,method:"stationary",backMeters:0,samples:n};
  const ux=vx/speed, uy=vy/speed;
  return {lat:s[0].lat-uy*backMeters/R*180/Math.PI,
    lng:s[0].lng-ux*backMeters/(R*Math.cos(lat0))*180/Math.PI,
    alt:s[0].alt, method:"backtrack", backMeters, samples:n,
    walkDirDeg:(Math.atan2(ux,uy)*180/Math.PI+360)%360};
}

const median=a=>{const b=[...a].sort((x,y)=>x-y);return b.length?b[Math.floor(b.length/2)]:null;};
async function groundElevation(lat,lng){
  try{
    const pts=[[lat,lng]];
    for(const r of [50,100,200]) for(let i=0;i<8;i++){
      const th=i*Math.PI/4;
      pts.push([lat+Math.cos(th)*r/111320, lng+Math.sin(th)*r/(111320*Math.cos(lat*Math.PI/180))]);
    }
    const q=`latitude=${pts.map(x=>x[0].toFixed(6)).join(",")}&longitude=${pts.map(x=>x[1].toFixed(6)).join(",")}`;
    const res=await fetch(`https://api.open-meteo.com/v1/elevation?${q}`);
    if(!res.ok) return null;
    const e=(await res.json()).elevation?.filter(x=>typeof x==="number");
    if(!e?.length) return null;
    return {center:e[0],min:Math.min(...e),median:median(e),max:Math.max(...e),spread:Math.max(...e)-Math.min(...e)};
  }catch{ return null; }
}
function heightVerdict(phoneElev,ground){
  if(phoneElev==null||!ground) return {verdict:"unknown",diff:null,confidence:"none"};
  const diff=Math.round((phoneElev-ground.center)*10)/10;
  const steep=ground.spread>15;
  if(Math.abs(diff)>8) return {verdict:"indoor_likely",diff,confidence:steep?"low":"high"};
  if(Math.abs(diff)<=5) return {verdict:"roadside_likely",diff,confidence:steep?"low":"high"};
  return {verdict:"uncertain",diff,confidence:"low"};
}
async function flushPending(env, pending){
  const est=backtrack(pending.samples);
  if(!est) return null;
  const first=[...pending.samples].sort((a,b)=>a.seq-b.seq)[0];
  const phoneElev=median(pending.samples.map(x=>x.elev).filter(x=>x!=null));
  const pressure=median(pending.samples.map(x=>x.pressure).filter(x=>x!=null));
  const ground=await groundElevation(est.lat,est.lng);
  const hv=heightVerdict(phoneElev,ground);
  const event={id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),
    type:"arrive", lat:est.lat, lng:est.lng, alt:est.alt??first.alt??null,
    raw_lat:first.lat, raw_lng:first.lng, address:first.address||null,
    ssid:first.ssid||null, src:"location-v3", seq:5,
    method:est.method, backMeters:est.backMeters, samples:est.samples,
    samplePoints:[...pending.samples].sort((a,b)=>a.seq-b.seq).map(x=>({
      seq:x.seq, lat:x.lat??null, lng:x.lng??null, alt:x.alt??null,
      elev:x.elev??null, pressure:x.pressure??null,
      address:x.address||null, ssid:x.ssid||null,
      received:x.received||x.ts||null})),
    walkDirDeg:est.walkDirDeg??null,
    phoneElev, pressure, groundElev:ground?.center??null,
    groundMin:ground?.min??null, groundMedian:ground?.median??null,
    groundMax:ground?.max??null, groundSpread:ground?.spread??null,
    heightDiff:hv.diff, heightVerdict:hv.verdict, heightConfidence:hv.confidence,
    ts:first.received, received:new Date().toISOString(), acked:false};
  const events=await load(env); events.push(event); await save(env,events);
  await env.EVENTS.delete("pending_arrive");
  return event;
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/health") return json({ ok: true });
    if (req.method === "GET" && url.pathname === "/ping") {
      if (url.searchParams.get("k") !== env.EVENT_TOKEN) return json({ error: "unauthorized" }, 401);
      if (url.searchParams.get("src")==="warmup" || parseInt(url.searchParams.get("seq"))<0)
        return json({ ok:true, warmup:true });
      const type = url.searchParams.get("type");
      if (!["arrive", "depart"].includes(type)) return json({ error: "bad type" }, 400);
      const event = { id: Date.now().toString(36)+Math.random().toString(36).slice(2,8), type,
        lat: parseNum(url.searchParams.get("lat")),
        lng: parseNum(url.searchParams.get("lng")),
        alt: parseNum(url.searchParams.get("alt")),
        elev: parseNum(url.searchParams.get("elev")),
        pressure: parseNum(url.searchParams.get("pressure")),
        address: url.searchParams.get("street")||null,
        ssid: url.searchParams.get("ssid")||null,
        src: url.searchParams.get("src")||null, seq: parseInt(url.searchParams.get("seq"))||0,
        ts: new Date().toISOString(), received: new Date().toISOString(), acked: false };
      if (type==="arrive" && event.src==="location-v3") {
        let pending=null;
        if (event.seq>0) { const v=await env.EVENTS.get("pending_arrive");
          pending=v?JSON.parse(v):null; }
        if (!pending || Date.now()-Date.parse(pending.updated)>60000)
          pending={samples:[],updated:event.received};
        if (!pending.samples.some(x=>x.seq===event.seq)) pending.samples.push(event);
        pending.updated=event.received;
        if (event.seq>=5 || pending.samples.length>=6) {
          const done=await flushPending(env,pending);
          return json({ ok:true, id:done?.id||null, aggregated:true });
        }
        await env.EVENTS.put("pending_arrive",JSON.stringify(pending));
        return json({ ok:true, pending:true, seq:event.seq });
      }
      if (type==="depart") await env.EVENTS.delete("pending_arrive");
      const events = await load(env); events.push(event); await save(env, events);
      return json({ ok: true, id: event.id });
    }
    const auth = req.headers.get("authorization") || "";
    if (auth !== `Bearer ${env.EVENT_TOKEN}`) return json({ error: "unauthorized" }, 401);
    if (req.method === "POST" && url.pathname === "/event") {
      const body = await req.json().catch(() => null);
      if (!body || !["arrive","depart"].includes(body.type)) return json({ error: "bad type" }, 400);
      const event = { id: Date.now().toString(36)+Math.random().toString(36).slice(2,8), type: body.type,
        lat: parseNum(body.lat), lng: parseNum(body.lng), alt: parseNum(body.alt),
        elev: parseNum(body.elev), pressure: parseNum(body.pressure),
        address: body.address??null, ssid: body.ssid??null,
        src: body.src??null, seq: body.seq??0,
        ts: body.ts??new Date().toISOString(), received: new Date().toISOString(), acked: false };
      if (body.type==="arrive" && event.src==="location-v3") {
        let pending=null;
        if (event.seq>0) { const v=await env.EVENTS.get("pending_arrive");
          pending=v?JSON.parse(v):null; }
        if (!pending || Date.now()-Date.parse(pending.updated)>60000)
          pending={samples:[],updated:event.received};
        if (!pending.samples.some(x=>x.seq===event.seq)) pending.samples.push(event);
        pending.updated=event.received;
        if (event.seq>=5 || pending.samples.length>=6) {
          const done=await flushPending(env,pending);
          return json({ ok:true, id:done?.id||null, aggregated:true });
        }
        await env.EVENTS.put("pending_arrive",JSON.stringify(pending));
        return json({ ok:true, pending:true, seq:event.seq });
      }
      if (body.type==="depart") await env.EVENTS.delete("pending_arrive");
      const events = await load(env); events.push(event); await save(env, events);
      return json({ ok: true, id: event.id });
    }
    if (req.method === "GET" && url.pathname === "/events") {
      const pv=await env.EVENTS.get("pending_arrive");
      if (pv) { const pending=JSON.parse(pv);
        if (Date.now()-Date.parse(pending.updated)>30000) await flushPending(env,pending); }
      const events = (await load(env)).filter(e=>!e.acked);
      events.sort((a,b)=>a.received.localeCompare(b.received));
      return json({ events });
    }
    if (req.method === "POST" && url.pathname === "/ack") {
      const body = await req.json().catch(() => null);
      if (!body?.id) return json({ error: "bad id" }, 400);
      const events = await load(env);
      for (const e of events) if (e.id===body.id) e.acked=true;
      await save(env, events);
      return json({ ok: true });
    }
    return json({ error: "not found" }, 404);
  },
};
function json(obj, status=200){ return new Response(JSON.stringify(obj),{status,headers:{"content-type":"application/json"}}); }
