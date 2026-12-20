// Parkster auto-parking event endpoint
// Events stored in ONE KV key ("events") so polling /events is a single
// KV read (free tier: 100k reads/day) instead of a list op (1k/day).
// GET  /ping?k=TOKEN&type=arrive|depart&lat=&lng=&alt=&ssid=&street=&src=
// POST /event {type,lat,lng,address,ts} (Bearer)   GET /events (Bearer)
// POST /ack {id} (Bearer)                          GET /health
async function load(env){ const v=await env.EVENTS.get("events"); return v?JSON.parse(v):[]; }
async function save(env,events){ const cutoff=Date.now()-86400000;
  const kept=events.filter(e=>Date.parse(e.received)>cutoff).slice(-100);
  await env.EVENTS.put("events",JSON.stringify(kept)); }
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
      const events = await load(env); events.push(event); await save(env, events);
      return json({ ok: true, id: event.id });
    }
    if (req.method === "GET" && url.pathname === "/events") {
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
