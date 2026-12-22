import { createClient } from 'npm:@supabase/supabase-js@2.89.0';

const appId = Deno.env.get('WECHAT_APP_ID');
const appSecret = Deno.env.get('WECHAT_APP_SECRET');
const callback = Deno.env.get('WECHAT_CALLBACK_URL');
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const hashPattern = /^[0-9a-f]{64}$/;
const statePattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const hex = (bytes: Uint8Array) => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
async function digest(value: string) {
  const bytes = new TextEncoder().encode(value);
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)));
}

Deno.serve(async request => {
  const origin = request.headers.get('origin');
  const headers = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': callback ? new URL(callback).origin : 'null',
    'Access-Control-Allow-Headers': 'content-type, authorization',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
  const reply = (status: number, data: object) => Response.json(data, { status, headers });
  if (!callback || !appId || !appSecret) return reply(503, { error: '微信登录尚未配置。' });
  if (origin !== headers['Access-Control-Allow-Origin']) return reply(403, { error: '请求来源无效。' });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') return reply(405, { error: '请求方式无效。' });

  try {
    const body = await request.json();
    if (body.action === 'begin') {
      if (typeof body.proofHash !== 'string' || !hashPattern.test(body.proofHash)) {
        return reply(400, { error: '登录请求无效。' });
      }
      const { data: attempt, error } = await db.from('wechat_login_attempts')
        .insert({ proof_hash: body.proofHash }).select('state').single();
      if (error) throw error;
      const url = new URL('https://open.weixin.qq.com/connect/qrconnect');
      url.search = new URLSearchParams({
        appid: appId, redirect_uri: callback, response_type: 'code',
        scope: 'snsapi_login', state: attempt.state,
      }).toString();
      url.hash = 'wechat_redirect';
      return reply(200, { url: url.href, state: attempt.state });
    }

    if (body.action === 'complete') {
      const { state, proof, code } = body;
      if (typeof state !== 'string' || !statePattern.test(state) || typeof proof !== 'string' ||
          !hashPattern.test(proof) || typeof code !== 'string' || !code || code.length > 256) {
        return reply(400, { error: '微信登录请求无效，请重新扫码。' });
      }
      const { data: attempt, error: attemptError } = await db.from('wechat_login_attempts')
        .delete().eq('state', state).eq('proof_hash', await digest(proof))
        .gt('expires_at', new Date().toISOString()).select('state').maybeSingle();
      if (attemptError) throw attemptError;
      if (!attempt) return reply(400, { error: '二维码已过期或已使用，请重新扫码。' });

      const api = new URL('https://api.weixin.qq.com/sns/oauth2/access_token');
      api.search = new URLSearchParams({
        appid: appId, secret: appSecret, code, grant_type: 'authorization_code',
      }).toString();
      const upstream = await fetch(api, { signal: AbortSignal.timeout(8000), redirect: 'error' });
      const identity = await upstream.json();
      if (!upstream.ok || identity.errcode || typeof identity.openid !== 'string' || !identity.openid) {
        return reply(401, { error: '微信未确认登录，请重新扫码。' });
      }
      const { data: account, error: accountError } = await db.from('wechat_accounts')
        .upsert({ app_id: appId, open_id: identity.openid }, { onConflict: 'app_id,open_id' })
        .select('id').single();
      if (accountError) throw accountError;
      const session = hex(crypto.getRandomValues(new Uint8Array(32)));
      const { data: row, error: sessionError } = await db.from('wechat_sessions')
        .insert({ account_id: account.id, token_hash: await digest(session) }).select('expires_at').single();
      if (sessionError) throw sessionError;
      return reply(200, { session, expiresAt: row.expires_at });
    }

    const token = request.headers.get('authorization')?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
    if (!token) return reply(401, { error: '请先扫码登录。' });
    const tokenHash = await digest(token);
    if (body.action === 'logout') {
      const { error } = await db.from('wechat_sessions').delete().eq('token_hash', tokenHash);
      if (error) throw error;
      return reply(200, { signedIn: false });
    }
    if (body.action === 'status') {
      const { data: session, error } = await db.from('wechat_sessions').select('expires_at')
        .eq('token_hash', tokenHash).gt('expires_at', new Date().toISOString()).maybeSingle();
      if (error) throw error;
      if (!session) return reply(401, { error: '登录已过期，请重新扫码。' });
      return reply(200, { signedIn: true, expiresAt: session.expires_at });
    }
    return reply(400, { error: '未知的登录操作。' });
  } catch {
    return reply(502, { error: '微信登录暂时无法完成，请稍后再试。' });
  }
});
