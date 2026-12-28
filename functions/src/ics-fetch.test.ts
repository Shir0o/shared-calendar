import { describe, expect, it, vi } from 'vitest';
import type { LookupFunction } from 'node:net';
import { fetchIcs, MAX_ICS_BYTES, type IcsFetchDeps, type IcsHttpResponse } from './ics-fetch.js';

class FakeResponse implements IcsHttpResponse {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  body: AsyncIterable<string | Uint8Array>;
  destroyed = false;

  constructor(opts: { status?: number; headers?: Record<string, string>; chunks?: (string | Uint8Array)[] } = {}) {
    this.status = opts.status ?? 200;
    this.headers = opts.headers ?? {};
    const chunks = opts.chunks ?? ['BEGIN:VCALENDAR\nEND:VCALENDAR'];
    this.body = (async function* () {
      for (const chunk of chunks) yield chunk;
    })();
  }

  destroy(): void {
    this.destroyed = true;
  }
}

function lookupAll(lookup: LookupFunction, hostname: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    lookup(hostname, { all: true }, (err, addresses) => (err ? reject(err) : resolve(addresses)));
  });
}

function lookupOne(lookup: LookupFunction, hostname: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    lookup(hostname, {}, (err, address, family) => (err ? reject(err) : resolve({ address, family })));
  });
}

const publicResolve = async () => [{ address: '203.0.113.10', family: 4 }];

describe('fetchIcs SSRF pinning', () => {
  it('resolves once and pins the validated address on the request connection', async () => {
    const resolve = vi.fn(publicResolve);
    let seenLookup: LookupFunction | undefined;
    const deps: IcsFetchDeps = {
      resolve,
      request: async (_url, { lookup }) => {
        seenLookup = lookup;
        return new FakeResponse();
      },
    };

    const text = await fetchIcs('https://feeds.example/calendar.ics', deps);

    expect(text).toContain('BEGIN:VCALENDAR');
    expect(resolve).toHaveBeenCalledTimes(1);
    expect(seenLookup).toBeTypeOf('function');
    expect(await lookupAll(seenLookup!, 'feeds.example')).toEqual([
      { address: '203.0.113.10', family: 4 },
    ]);
    expect(await lookupOne(seenLookup!, 'feeds.example')).toEqual({
      address: '203.0.113.10',
      family: 4,
    });
  });

  it('rejects a hostname resolving to a private address before requesting', async () => {
    const request = vi.fn();
    const deps: IcsFetchDeps = {
      resolve: async () => [{ address: '169.254.169.254', family: 4 }],
      request,
    };

    await expect(fetchIcs('https://rebind.example/feed.ics', deps)).rejects.toMatchObject({
      code: 'invalid-argument',
    });
    expect(request).not.toHaveBeenCalled();
  });

  it('validates and pins each redirect hop', async () => {
    const resolve = vi.fn(async (hostname: string) =>
      hostname === 'a.example'
        ? [{ address: '203.0.113.10', family: 4 }]
        : [{ address: '203.0.113.20', family: 4 }],
    );
    const lookups: LookupFunction[] = [];
    const deps: IcsFetchDeps = {
      resolve,
      request: async (url, { lookup }) => {
        lookups.push(lookup!);
        if (url.hostname === 'a.example') {
          return new FakeResponse({ status: 302, headers: { location: 'https://b.example/feed.ics' } });
        }
        return new FakeResponse();
      },
    };

    await fetchIcs('https://a.example/feed.ics', deps);

    expect(resolve.mock.calls.map(([host]) => host)).toEqual(['a.example', 'b.example']);
    expect(lookups).toHaveLength(2);
    expect(await lookupAll(lookups[1], 'b.example')).toEqual([
      { address: '203.0.113.20', family: 4 },
    ]);
  });

  it('rejects a redirect to a hostname that resolves privately', async () => {
    const request = vi.fn(async (url: URL) =>
      url.hostname === 'a.example'
        ? new FakeResponse({ status: 302, headers: { location: 'https://internal.example/feed.ics' } })
        : new FakeResponse(),
    );
    const deps: IcsFetchDeps = {
      resolve: async (hostname: string) =>
        hostname === 'a.example'
          ? [{ address: '203.0.113.10', family: 4 }]
          : [{ address: '127.0.0.1', family: 4 }],
      request,
    };

    await expect(fetchIcs('https://a.example/feed.ics', deps)).rejects.toMatchObject({
      code: 'invalid-argument',
    });
    expect(request).toHaveBeenCalledTimes(1);
  });
});

describe('fetchIcs response size cap', () => {
  it('rejects a streamed body over the byte cap and destroys the response', async () => {
    const res = new FakeResponse({ chunks: [new Uint8Array(MAX_ICS_BYTES + 1)] });
    const deps: IcsFetchDeps = { resolve: publicResolve, request: async () => res };

    await expect(fetchIcs('https://feeds.example/feed.ics', deps)).rejects.toMatchObject({
      code: 'failed-precondition',
    });
    expect(res.destroyed).toBe(true);
  });

  it('rejects an oversized Content-Length before reading the body', async () => {
    const res = new FakeResponse({ headers: { 'content-length': String(MAX_ICS_BYTES + 1) } });
    const deps: IcsFetchDeps = { resolve: publicResolve, request: async () => res };

    await expect(fetchIcs('https://feeds.example/feed.ics', deps)).rejects.toMatchObject({
      code: 'failed-precondition',
    });
    expect(res.destroyed).toBe(true);
  });
});
