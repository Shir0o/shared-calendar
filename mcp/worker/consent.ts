// Consent screen = the team-password gate.
//
// GET  /authorize renders the form bound to this browser by the provider's
//      consent handle (cookie + one-time handle, no CSRF token of our own).
// POST /authorize verifies the password against Firebase Auth, then issues the
//      authorization code for the shared member account.
import type { AuthRequest, ConsentTransaction, OAuthHelpers } from '@cloudflare/workers-oauth-provider';

export interface ConsentRateLimiterBinding {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface ConsentEnv {
  OAUTH_PROVIDER: OAuthHelpers;
  FIREBASE_WEB_API_KEY?: string;
  MEMBER_EMAIL: string;
  MCP_ACCESS_PASSWORD?: string;
  CONSENT_RATE_LIMITER: ConsentRateLimiterBinding;
  CONSENT_RATE_LIMIT_SALT?: string;
}

export async function handleConsent(request: Request, env: ConsentEnv): Promise<Response> {
  const helpers = env.OAUTH_PROVIDER;

  if (request.method === 'GET') {
    const authRequest = await helpers.parseAuthRequest(request);
    const consent = await helpers.beginConsent(authRequest);
    return form(authRequest, consent, null);
  }
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, POST' } });
  }

  const limited = await rateLimit(request, env);
  if (limited) return limited;

  const body = await request.formData();
  const password = String(body.get('password') ?? '');
  const handle = String(body.get('handle') ?? '');
  const authRequest = await helpers.parseAuthRequest(request);

  if (!(await verifyTeamPassword(env, password))) {
    // Consume nothing: the old handle stays bound to this browser, but we mint a
    // fresh one so a stolen page cannot be replayed.
    const consent = await helpers.beginConsent(authRequest);
    return form(authRequest, consent, 'That password was not accepted.', 401);
  }

  const approved = await helpers.approveConsent(request, handle, { scope: authRequest.scope });
  const { redirectTo } = await helpers.completeAuthorization({
    request: approved.request,
    userId: env.MEMBER_EMAIL,
    metadata: { email: env.MEMBER_EMAIL, source: 'team-password' },
    scope: approved.request.scope,
    props: { email: env.MEMBER_EMAIL },
  });

  const headers = new Headers(approved.headers);
  headers.set('location', redirectTo);
  return new Response(null, { status: 302, headers });
}

const RATE_LIMIT_RETRY_AFTER_SECONDS = 60;
// Dedicated domain-separated salt: buckets never key off optional auth secrets.
const DEFAULT_RATE_LIMIT_SALT = 'lattice-consent-rate-limit-v1';

async function rateLimit(request: Request, env: ConsentEnv): Promise<Response | null> {
  const key = await rateLimitKey(request, env);
  const outcome = await env.CONSENT_RATE_LIMITER.limit({ key });
  if (outcome.success) return null;
  return new Response('Too many attempts. Try again later.', {
    status: 429,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'retry-after': String(RATE_LIMIT_RETRY_AFTER_SECONDS),
    },
  });
}

async function rateLimitKey(request: Request, env: ConsentEnv): Promise<string> {
  const salt = env.CONSENT_RATE_LIMIT_SALT || DEFAULT_RATE_LIMIT_SALT;
  const ip = request.headers.get('cf-connecting-ip') ?? 'unknown';
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(salt),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(ip)));
  return Array.from(signature, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function verifyTeamPassword(env: ConsentEnv, password: string): Promise<boolean> {
  if (!password) return false;
  if (env.MCP_ACCESS_PASSWORD) {
    const encoder = new TextEncoder();
    const [provided, wanted] = await Promise.all([
      crypto.subtle.digest('SHA-256', encoder.encode(password)),
      crypto.subtle.digest('SHA-256', encoder.encode(env.MCP_ACCESS_PASSWORD)),
    ]);
    const a = new Uint8Array(provided);
    const b = new Uint8Array(wanted);
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
    if (diff === 0) return true;
  }
  if (!env.FIREBASE_WEB_API_KEY) return false;
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(env.FIREBASE_WEB_API_KEY)}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: env.MEMBER_EMAIL, password, returnSecureToken: false }),
    },
  );
  return res.ok;
}

function form(authRequest: AuthRequest, consent: ConsentTransaction, error: string | null, status = 200): Response {
  const client = hostnameOf(authRequest.redirectUri);
  const headers = new Headers(consent.headers);
  headers.set('content-type', 'text/html; charset=utf-8');
  headers.set(
    'content-security-policy',
    "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  );
  headers.set('x-frame-options', 'DENY');
  headers.set('x-content-type-options', 'nosniff');
  headers.set('referrer-policy', 'no-referrer');
  headers.set('strict-transport-security', 'max-age=31536000; includeSubDomains');
  headers.set('cache-control', 'no-store');
  return new Response(page(client, consent.handle, error), { status, headers });
}

function hostnameOf(uri: string): string {
  try {
    return new URL(uri).hostname;
  } catch {
    return 'the requesting app';
  }
}

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function page(client: string, handle: string, error: string | null): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Connect Claude to the team calendar</title>
<style>
  :root { color-scheme: dark; }
  body { margin:0; min-height:100vh; display:grid; place-items:center; background:#0f1115; color:#e8eaf0;
         font:15px/1.6 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { width:min(24rem, calc(100vw - 3rem)); padding:2.25rem; background:#151821;
         border:1px solid #242938; border-radius:14px; }
  h1 { font-size:1.1rem; letter-spacing:-0.01em; margin:0 0 .35rem; }
  p { color:#9aa2b1; margin:0 0 1.25rem; font-size:.9rem; }
  label { display:block; font-size:.72rem; letter-spacing:.1em; text-transform:uppercase; color:#7d8595; margin-bottom:.4rem; }
  input[type=password] { width:100%; box-sizing:border-box; padding:.65rem .75rem; border-radius:8px;
         border:1px solid #2c3242; background:#0f1115; color:#e8eaf0; font:inherit; }
  input[type=password]:focus { outline:2px solid #5b8cff; outline-offset:1px; border-color:transparent; }
  .err { color:#ff9a9a; font-size:.85rem; margin:.75rem 0 0; }
  button { margin-top:1.25rem; width:100%; padding:.7rem 1rem; border:0; border-radius:8px;
         background:#5b8cff; color:#0b0d12; font:600 .9rem/1 inherit; cursor:pointer; }
  button:hover { background:#7aa2ff; }
  .fine { color:#69707f; font-size:.75rem; margin:1rem 0 0; }
  .scope { color:#9aa2b1; font-size:.8rem; margin:0 0 1.25rem; padding-left:1.1rem; }
  .scope li { margin:0 0 .35rem; }
</style>
</head>
<body>
<main>
  <h1>Connect Claude to the team calendar</h1>
  <p><strong>${esc(client)}</strong> is asking to read and change the shared calendar on behalf of the team, with full
     rights to edit and delete any event (more than a team member has in the app). It will act for whoever uses that AI assistant, and what it reads is sent to the assistant's provider.</p>
  <ul class="scope">
    <li><strong>Reads</strong> every event, past and future: title, category, start and end, all-day flag,
        duration, location, notes, recurrence, and whether it came from Google Calendar.</li>
    <li><strong>Changes</strong>: it can create, edit and delete any event. Each change is written to the
        calendar's audit log with the time, action, event ids and a short summary.</li>
    <li><strong>Never</strong> reads the admin list, Google Calendar feed links, or anyone's account details.</li>
    <li><strong>Lasts</strong> 30 days from approval (access tokens last 1 hour), then asks again.
        Disconnecting this connector in the assistant's settings stops that assistant from using it, but the
        approval itself stays valid until it expires. To cut off access sooner, ask the calendar owner, who
        can revoke every connected assistant at once.</li>
  </ul>
  <form method="post">
    <input type="hidden" name="handle" value="${esc(handle)}">
    <label for="password">Team password</label>
    <input id="password" name="password" type="password" autocomplete="current-password" required autofocus>
    ${error ? `<p class="err">${esc(error)}</p>` : ''}
    <button type="submit">Connect</button>
  </form>
  <p class="fine">Only connect if you trust this assistant with the whole team calendar.</p>
</main>
</body>
</html>`;
}
