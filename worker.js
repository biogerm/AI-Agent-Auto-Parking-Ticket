// Parkster auto-parking event endpoint
// POST /event   {type:"arrive"|"depart", lat, lng, address?, ts}  (Bearer auth)
// GET  /events?since=<id>                                          (Bearer auth)
// POST /ack     {id}                                               (Bearer auth)
// GET  /ping?k=<token>&type=arrive|depart&lat=&lng=&ssid=&street=&src=  (Shortcut 用)
// GET  /health
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/health") return json({ ok: true });
    if (req.method === "GET" && url.pathname === "/ping") {
      if (url.searchParams.get("k") !== env.EVENT_TOKEN) return json({ error: "unauthorized" }, 401);
      const type = url.searchParams.get("type");
      if (!["arrive", "depart"].includes(type)) return json({ error: "bad type" }, 400);
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      const event = {
        id, type,
        lat: parseFloat(url.searchParams.get("lat")) || null,
        lng: parseFloat(url.searchParams.get("lng")) || null,
        address: url.searchParams.get("street") || null,
        ssid: url.searchParams.get("ssid") || null,
        src: url.searchParams.get("src") || null,
        ts: new Date().toISOString(), received: new Date().toISOString(), acked: false,
      };
      await env.EVENTS.put(`event:${id}`, JSON.stringify(event), { expirationTtl: 86400 });
      return json({ ok: true, id });
    }
    const auth = req.headers.get("authorization") || "";
    if (auth !== `Bearer ${env.EVENT_TOKEN}`) return json({ error: "unauthorized" }, 401);

    if (req.method === "POST" && url.pathname === "/event") {
      const body = await req.json().catch(() => null);
      if (!body || !["arrive", "depart"].includes(body.type)) return json({ error: "bad type" }, 400);
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      const event = {
        id, type: body.type,
        lat: body.lat ?? null, lng: body.lng ?? null,
        address: body.address ?? null,
        ts: body.ts ?? new Date().toISOString(),
        received: new Date().toISOString(), acked: false,
      };
      await env.EVENTS.put(`event:${id}`, JSON.stringify(event), { expirationTtl: 86400 });
      return json({ ok: true, id });
    }

    if (req.method === "GET" && url.pathname === "/events") {
      const list = await env.EVENTS.list({ prefix: "event:" });
      const events = [];
      for (const k of list.keys) {
        const v = await env.EVENTS.get(k.name);
        if (v) { const e = JSON.parse(v); if (!e.acked) events.push(e); }
      }
      events.sort((a, b) => a.received.localeCompare(b.received));
      return json({ events });
    }

    if (req.method === "POST" && url.pathname === "/ack") {
      const body = await req.json().catch(() => null);
      if (!body?.id) return json({ error: "bad id" }, 400);
      const v = await env.EVENTS.get(`event:${body.id}`);
      if (v) { const e = JSON.parse(v); e.acked = true; await env.EVENTS.put(`event:${body.id}`, JSON.stringify(e), { expirationTtl: 86400 }); }
      return json({ ok: true });
    }

    return json({ error: "not found" }, 404);
  },
};
function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json" } });
}
