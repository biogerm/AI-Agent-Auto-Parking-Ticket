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
async function load(env){ const v=await env.EVENTS.get("events"); return v?JSON.parse(v):[]; }
async function save(env,events){ const cutoff=Date.now()-86400000;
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
async function flushPending(env, pending){
  const est=backtrack(pending.samples);
  if(!est) return null;
  const first=[...pending.samples].sort((a,b)=>a.seq-b.seq)[0];
  const event={id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),
    type:"arrive", lat:est.lat, lng:est.lng, alt:est.alt??first.alt??null,
    raw_lat:first.lat, raw_lng:first.lng, address:first.address||null,
    ssid:first.ssid||null, src:"location-v3", seq:5,
    method:est.method, backMeters:est.backMeters, samples:est.samples,
    walkDirDeg:est.walkDirDeg??null,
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
      const type = url.searchParams.get("type");
      if (!["arrive", "depart"].includes(type)) return json({ error: "bad type" }, 400);
      const event = { id: Date.now().toString(36)+Math.random().toString(36).slice(2,8), type,
        lat: parseFloat(url.searchParams.get("lat"))||null,
        lng: parseFloat(url.searchParams.get("lng"))||null,
        alt: parseFloat(url.searchParams.get("alt"))||null,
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
        lat: body.lat??null, lng: body.lng??null, alt: body.alt??null, address: body.address??null,
        ts: body.ts??new Date().toISOString(), received: new Date().toISOString(), acked: false };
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
