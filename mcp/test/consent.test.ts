import { describe, expect, it } from 'vitest';
import { handleConsent } from '../worker/consent';

class FakeLimiter {
  keys: string[] = [];
  private readonly allowed: boolean;
  constructor(allowed: boolean) {
    this.allowed = allowed;
  }
  limit = async ({ key }: { key: string }) => {
    this.keys.push(key);
    return { success: this.allowed };
  };
}

function makeEnv(limiter: FakeLimiter, overrides: Record<string, unknown> = {}) {
  return {
    OAUTH_PROVIDER: {},
    MEMBER_EMAIL: 'members@example.com',
    CONSENT_RATE_LIMITER: limiter,
    ...overrides,
  } as unknown as Parameters<typeof handleConsent>[1];
}

function post(ip: string): Request {
  return new Request('https://mcp.example.com/authorize', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', 'cf-connecting-ip': ip },
    body: 'password=secret&handle=handle',
  });
}

describe('MCP consent rate limiting', () => {
  it('returns 429 from the atomic limiter before checking the password', async () => {
    const limiter = new FakeLimiter(false);
    const response = await handleConsent(post('198.51.100.7'), makeEnv(limiter));

    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('60');
    expect(limiter.keys).toHaveLength(1);
  });

  it('derives distinct per-IP keys without any auth secrets configured', async () => {
    const limiter = new FakeLimiter(false);
    const env = makeEnv(limiter);

    await handleConsent(post('198.51.100.1'), env);
    await handleConsent(post('198.51.100.1'), env);
    await handleConsent(post('198.51.100.2'), env);

    expect(limiter.keys[0]).toBe(limiter.keys[1]);
    expect(limiter.keys[2]).not.toBe(limiter.keys[0]);
    expect(limiter.keys.includes('fallback')).toBe(false);
  });

  it('does not derive buckets from optional auth secrets', async () => {
    const withPassword = new FakeLimiter(false);
    const withoutSecrets = new FakeLimiter(false);

    await handleConsent(
      post('203.0.113.5'),
      makeEnv(withPassword, { CONSENT_RATE_LIMIT_SALT: 'dedicated-salt', MCP_ACCESS_PASSWORD: 'one' }),
    );
    await handleConsent(
      post('203.0.113.5'),
      makeEnv(withoutSecrets, { CONSENT_RATE_LIMIT_SALT: 'dedicated-salt' }),
    );
    await handleConsent(
      post('203.0.113.5'),
      makeEnv(withoutSecrets, { CONSENT_RATE_LIMIT_SALT: 'dedicated-salt', MCP_AUTH_TOKEN: 'other' }),
    );

    expect(withPassword.keys[0]).toBe(withoutSecrets.keys[0]);
    expect(withoutSecrets.keys[1]).toBe(withoutSecrets.keys[0]);
  });

  it('uses the dedicated salt to derive the key', async () => {
    const saltA = new FakeLimiter(false);
    const saltB = new FakeLimiter(false);

    await handleConsent(post('203.0.113.5'), makeEnv(saltA, { CONSENT_RATE_LIMIT_SALT: 'salt-a' }));
    await handleConsent(post('203.0.113.5'), makeEnv(saltB, { CONSENT_RATE_LIMIT_SALT: 'salt-b' }));

    expect(saltA.keys[0]).not.toBe(saltB.keys[0]);
  });
});
