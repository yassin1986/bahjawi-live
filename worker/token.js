// Bahjawi Live — Cloudflare Worker: LiveKit access-token endpoint
// NOTE: the original Worker code was deployed from the Cloudflare dashboard
// and is not in git. This is a clean-room template with the same job:
// POST /token { room, name, key } -> { token }
// Secrets live ONLY here (env): LIVEKIT_API_KEY_ID, LIVEKIT_API_SECRET
// Deploy: wrangler deploy  (set secrets with: wrangler secret put ...)

function b64url(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlText(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }

async function sign(payload, secret) {
  const enc = new TextEncoder();
  const header = { alg: 'HS256', typ: 'JWT' };
  const head = b64urlText(JSON.stringify(header));
  const body = b64urlText(JSON.stringify(payload));
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(head + '.' + body));
  return head + '.' + body + '.' + b64url(sig);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Content-Type': 'application/json',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (url.pathname !== '/token' || request.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'not found' }), { status: 404, headers: cors });
    }
    let data = {};
    try { data = await request.json(); } catch (e) {}
    const room = String(data.room || 'room').slice(0, 80);
    const name = String(data.name || 'guest').slice(0, 80);
    const now = Math.floor(Date.now() / 1000);
    const token = await sign({
      iss: env.LIVEKIT_API_KEY_ID,
      sub: name,
      iat: now,
      exp: now + 6 * 3600,
      jti: crypto.randomUUID(),
      video: { room, roomJoin: true, canPublish: true, canSubscribe: true, canPublishData: true },
      name,
    }, env.LIVEKIT_API_SECRET);
    return new Response(JSON.stringify({ token }), { headers: cors });
  },
};
