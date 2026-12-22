import * as Sentry from '@sentry/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createBeforeSend,
  createBeforeSendTransaction,
  initSentry,
  isNoisyRequest,
  MAX_EVENTS_PER_SESSION,
  scrubBreadcrumb,
} from './sentry';

vi.mock('@sentry/react', () => ({
  init: vi.fn(),
  breadcrumbsIntegration: vi.fn((options) => ({ name: 'Breadcrumbs', options })),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.mocked(Sentry.init).mockClear();
  vi.mocked(Sentry.breadcrumbsIntegration).mockClear();
});

describe('isNoisyRequest', () => {
  it('skips Google background traffic', () => {
    expect(isNoisyRequest('https://www.google.com/recaptcha/api2/clr')).toBe(true);
    expect(
      isNoisyRequest('https://firestore.googleapis.com/google.firestore.v1.Firestore/Listen/channel'),
    ).toBe(true);
  });

  it('keeps app requests and look-alike hosts', () => {
    expect(isNoisyRequest('/api/events')).toBe(false);
    expect(isNoisyRequest('https://example.com/google.com')).toBe(false);
    expect(isNoisyRequest('https://notgoogle.com/')).toBe(false);
  });
});

describe('createBeforeSend', () => {
  it('strips user email, username, and ip_address while preserving id', () => {
    const beforeSend = createBeforeSend();
    const event = {
      user: {
        id: 'uid-123',
        email: 'user@example.com',
        username: 'alice',
        ip_address: '1.2.3.4',
      },
    } as Sentry.ErrorEvent;

    const scrubbed = beforeSend(event);
    expect(scrubbed?.user?.id).toBe('uid-123');
    expect(scrubbed?.user?.email).toBeUndefined();
    expect(scrubbed?.user?.username).toBeUndefined();
    expect(scrubbed?.user?.ip_address).toBeUndefined();
  });

  it('strips request query strings, cookies, sensitive headers, and extra fields', () => {
    const beforeSend = createBeforeSend();
    const event = {
      user: { id: 'uid-123', email: 'user@example.com' },
      request: {
        url: 'https://calendar.example/events?token=secret#frag',
        cookies: { session: 'abc' },
        headers: {
          Cookie: 'session=abc',
          Authorization: 'Bearer xyz',
          'X-Api-Key': 'key',
          'User-Agent': 'test',
        },
      },
      extra: {
        email: 'user@example.com',
        icsUrl: 'https://calendar.google.com/private.ics?secret=1',
        note: 'see https://calendar.example/x?token=secret#frag',
        safe: 'ok',
      },
    } as Sentry.ErrorEvent;

    const scrubbed = beforeSend(event);
    expect(scrubbed?.user?.id).toBe('uid-123');
    expect(scrubbed?.request?.url).toBe('https://calendar.example/events');
    expect(scrubbed?.request?.cookies).toBeUndefined();
    expect(scrubbed?.request?.headers).toEqual({ 'User-Agent': 'test' });
    expect(scrubbed?.extra?.email).toBeUndefined();
    expect(scrubbed?.extra?.icsUrl).toBeUndefined();
    expect(scrubbed?.extra?.note).toBe('see https://calendar.example/x');
    expect(scrubbed?.extra?.safe).toBe('ok');
  });

  it('scrubs message, exceptions, tags, contexts, request.data and nested extra', () => {
    const beforeSend = createBeforeSend();
    const event = {
      message: 'failed for user@example.com at https://app.example/x?token=secret#frag',
      exception: {
        values: [
          {
            type: 'Error',
            value: 'bad email user@example.com token https://api.example/y?secret=1',
          },
        ],
      },
      tags: {
        route: 'https://app.example/c?token=secret',
        email: 'user@example.com',
        safe: 'ok',
      },
      contexts: {
        state: {
          state: {
            type: 'redux',
            value: {
              email: 'user@example.com',
              nested: ['a@b.co', 'https://x.example/p?q=1'],
            },
          },
        },
      },
      request: {
        data: {
          email: 'user@example.com',
          note: 'see https://x.example/a?b=1',
          items: [{ secret: 's', safe: 'ok' }],
        },
      },
      extra: {
        nested: {
          email: 'user@example.com',
          arr: [{ icsUrl: 'https://x/y.ics?k=1', note: 'at https://x.example/p?q=1' }],
        },
        safe: 'ok',
      },
    } as unknown as Sentry.ErrorEvent;

    const scrubbed = beforeSend(event)!;
    expect(scrubbed.message).toBe('failed for [redacted-email] at https://app.example/x');
    expect(scrubbed.exception?.values?.[0]?.value).toBe(
      'bad email [redacted-email] token https://api.example/y',
    );
    expect(scrubbed.tags).toEqual({ route: 'https://app.example/c', safe: 'ok' });
    expect(scrubbed.contexts?.state).toEqual({
      state: { type: 'redux', value: { nested: ['[redacted-email]', 'https://x.example/p'] } },
    });
    expect(scrubbed.request?.data).toEqual({
      note: 'see https://x.example/a',
      items: [{ safe: 'ok' }],
    });
    expect(scrubbed.extra?.nested).toEqual({
      arr: [{ note: 'at https://x.example/p' }],
    });
    expect(scrubbed.extra?.safe).toBe('ok');
  });

  it('allows MAX_EVENTS_PER_SESSION events and drops subsequent ones', () => {
    const beforeSend = createBeforeSend();
    for (let i = 0; i < MAX_EVENTS_PER_SESSION; i += 1) {
      expect(beforeSend({ event_id: `evt-${i}` } as Sentry.ErrorEvent)).not.toBeNull();
    }
    expect(beforeSend({ event_id: 'evt-overflow' } as Sentry.ErrorEvent)).toBeNull();
  });
});

describe('createBeforeSendTransaction', () => {
  it('scrubs transaction metadata and spans', () => {
    const beforeSendTransaction = createBeforeSendTransaction();
    const transaction = {
      type: 'transaction',
      transaction: 'GET https://api.example/events?token=secret',
      tags: { email: 'user@example.com', route: 'https://app.example/c?x=1' },
      spans: [
        {
          span_id: '1',
          trace_id: 't',
          start_timestamp: 0,
          data: {
            'http.url': 'https://api.example/e?token=1',
            email: 'user@example.com',
            ok: 'yes',
          },
          description: 'GET https://api.example/e?secret=1',
        },
      ],
      request: { url: 'https://app.example/events?token=1' },
      extra: { nested: ['user@example.com'] },
    } as unknown as Sentry.Event;

    const scrubbed = beforeSendTransaction(transaction)!;
    expect(scrubbed.transaction).toBe('GET https://api.example/events');
    expect(scrubbed.tags).toEqual({ route: 'https://app.example/c' });
    expect(scrubbed.spans?.[0]?.description).toBe('GET https://api.example/e');
    expect(scrubbed.spans?.[0]?.data).toMatchObject({
      'http.url': 'https://api.example/e',
      ok: 'yes',
    });
    expect((scrubbed.spans?.[0]?.data as Record<string, unknown>).email).toBeUndefined();
    expect(scrubbed.request?.url).toBe('https://app.example/events');
    expect(scrubbed.extra?.nested).toEqual(['[redacted-email]']);
  });
});

describe('initSentry consent gate', () => {
  it('does not initialize until consent is granted, then initializes once', () => {
    vi.stubEnv('PROD', 'true');
    vi.stubEnv('VITE_SENTRY_DSN', 'https://key@example.ingest.sentry.io/1');
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
    });

    initSentry();
    expect(Sentry.init).not.toHaveBeenCalled();

    store.set('lattice.telemetry-consent', 'granted');
    initSentry();
    expect(Sentry.init).toHaveBeenCalledTimes(1);
    expect(Sentry.breadcrumbsIntegration).toHaveBeenCalledWith({ dom: false });
    const options = vi.mocked(Sentry.init).mock.calls[0]?.[0];
    expect(options?.tracesSampleRate).toBeUndefined();

    initSentry();
    expect(Sentry.init).toHaveBeenCalledTimes(1);
  });
});

describe('scrubBreadcrumb', () => {
  it('strips query strings from breadcrumb URLs and data', () => {
    const breadcrumb = {
      category: 'fetch',
      data: {
        url: 'https://api.example/events?token=secret#frag',
        status_code: 200,
        body: 'GET https://api.example/x?secret=1',
      },
    } as Sentry.Breadcrumb;

    const scrubbed = scrubBreadcrumb(breadcrumb);
    expect(scrubbed?.data?.url).toBe('https://api.example/events');
    expect(scrubbed?.data?.body).toBe('GET https://api.example/x');
    expect(scrubbed?.data?.status_code).toBe(200);
  });

  it('omits console and email-containing breadcrumbs', () => {
    expect(scrubBreadcrumb({ category: 'console', message: 'raw' } as Sentry.Breadcrumb)).toBeNull();
    expect(
      scrubBreadcrumb({ category: 'ui.click', message: 'clicked user@example.com' } as Sentry.Breadcrumb),
    ).toBeNull();
  });

  it('omits UI breadcrumbs that capture title attributes', () => {
    expect(
      scrubBreadcrumb({
        category: 'ui.click',
        message: 'button[title="Team offsite"]',
      } as Sentry.Breadcrumb),
    ).toBeNull();
    expect(
      scrubBreadcrumb({
        category: 'ui.input',
        data: { selector: 'a[title="Dentist"]' },
      } as Sentry.Breadcrumb),
    ).toBeNull();
    expect(
      scrubBreadcrumb({ category: 'ui.click', message: 'button#add-event' } as Sentry.Breadcrumb),
    ).not.toBeNull();
  });
});
