import type * as Sentry from '@sentry/react';
import { describe, expect, it } from 'vitest';
import { createBeforeSend, isNoisyRequest, MAX_EVENTS_PER_SESSION, scrubBreadcrumb } from './sentry';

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

  it('allows MAX_EVENTS_PER_SESSION events and drops subsequent ones', () => {
    const beforeSend = createBeforeSend();
    for (let i = 0; i < MAX_EVENTS_PER_SESSION; i += 1) {
      expect(beforeSend({ event_id: `evt-${i}` } as Sentry.ErrorEvent)).not.toBeNull();
    }
    expect(beforeSend({ event_id: 'evt-overflow' } as Sentry.ErrorEvent)).toBeNull();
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
});
