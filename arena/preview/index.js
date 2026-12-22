// Owner-private preview. No read route or client-side database credentials.
// A retry of the same submission is safe even if the first response was lost.
const reply = (status, data) => Response.json(data, { status, headers: {'Cache-Control':'no-store'} });
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/invites') {
      return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not found',{status:404});
    }
    if (request.method !== 'POST') return reply(405, { error:'Use POST' });
    if (request.headers.get('Origin') !== url.origin ||
        !request.headers.get('Content-Type')?.startsWith('application/json')) return reply(403,{error:'Invalid source'});
    if (+request.headers.get('Content-Length') > 2048) return reply(413,{error:'Too large'});
    let data;
    try {
      const body=await request.text();
      if (body.length>2048) return reply(413,{error:'Too large'});
      data=JSON.parse(body);
    } catch { return reply(400,{error:'Invalid request'}); }
    const {station,handle,email,duo,receipt} = data || {};
    if (station!==5 || !['paired','solo'].includes(duo) ||
        typeof handle!=='string' || !handle.trim() || handle.length>40 || /[\u0000-\u001f]/.test(handle) ||
        typeof email!=='string' || email.length>254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ||
        typeof receipt!=='string' || !/^[a-f0-9-]{36}$/.test(receipt)) return reply(422,{error:'Check your details'});
    try {
      const saved=await env.DB.prepare(
        'INSERT INTO station_requests (receipt,station,handle,duo,email) VALUES (?,?,?,?,?) ON CONFLICT(receipt) DO NOTHING'
      ).bind(receipt,station,handle.trim(),duo,email.trim()).run();
      if (!saved.success) throw new Error();
      if (!saved.meta.changes) {
        const same=await env.DB.prepare(
          'SELECT 1 FROM station_requests WHERE receipt=? AND handle=? AND duo=? AND email=?'
        ).bind(receipt,handle.trim(),duo,email.trim()).first();
        if (!same) return reply(409,{error:'Retry with a new receipt'});
      }
      return reply(201,{received:true,receipt});
    } catch { return reply(503,{error:'Try email'}); }
  },
};
