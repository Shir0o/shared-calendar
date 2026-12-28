// Outbound ICS feed fetching with SSRF protection.
//
// DNS is resolved and validated once per hop, then the validated address is
// pinned into the connection lookup so a rebinding answer cannot swap in a
// private address between validation and the TLS connect (redirect hops are
// validated and pinned independently). Response bytes are capped.
import { lookup } from 'node:dns/promises';
import { request as httpsRequest } from 'node:https';
import { isIP, type LookupFunction } from 'node:net';

/** Maximum accepted ICS response body size. */
export const MAX_ICS_BYTES = 5 * 1024 * 1024;

export type IcsFetchErrorCode = 'invalid-argument' | 'failed-precondition' | 'deadline-exceeded';

export class IcsFetchError extends Error {
  readonly code: IcsFetchErrorCode;

  constructor(code: IcsFetchErrorCode, message: string) {
    super(message);
    this.name = 'IcsFetchError';
    this.code = code;
  }
}

const FETCH_TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 3;

export interface IcsLookupAddress {
  address: string;
  family: number;
}

export type IcsResolveHost = (hostname: string) => Promise<IcsLookupAddress[]>;

export interface IcsHttpResponse {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  body: AsyncIterable<string | Uint8Array>;
  destroy(): void;
}

export interface IcsFetchDeps {
  resolve?: IcsResolveHost;
  request?: (
    url: URL,
    options: { lookup?: LookupFunction; signal: AbortSignal },
  ) => Promise<IcsHttpResponse>;
}

function parseIpv6(ip: string): number[] | null {
  let s = ip.toLowerCase();
  const zone = s.indexOf('%');
  if (zone >= 0) s = s.slice(0, zone);
  const lastColon = s.lastIndexOf(':');
  if (lastColon < 0) return null;
  const tail = s.slice(lastColon + 1);
  if (tail.includes('.')) {
    const parts = tail.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
    s = `${s.slice(0, lastColon + 1)}${((parts[0] << 8) | parts[1]).toString(16)}:${((parts[2] << 8) | parts[3]).toString(16)}`;
  }
  const halves = s.split('::');
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(':') : [];
  const tailParts = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const missing = 8 - head.length - tailParts.length;
  if (halves.length === 1 && missing !== 0) return null;
  if (missing < 0) return null;
  const groups = [
    ...head,
    ...Array<string>(halves.length === 2 ? missing : 0).fill('0'),
    ...tailParts,
  ].map((g) => (/^[0-9a-f]{1,4}$/.test(g) ? parseInt(g, 16) : NaN));
  if (groups.length !== 8 || groups.some((n) => Number.isNaN(n))) return null;
  return groups;
}

function isBlockedIp(ip: string): boolean {
  const addr = ip.toLowerCase().replace(/^\[|\]$/g, '');
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(addr);
  if (v4) {
    const octets = v4.slice(1).map(Number);
    if (octets.some((n) => n > 255)) return true;
    const [a, b, c] = octets;
    return (
      a === 0 || // unspecified / this-network
      a === 10 || // private
      (a === 100 && b >= 64 && b <= 127) || // CGNAT 100.64.0.0/10
      a === 127 || // loopback
      (a === 169 && b === 254) || // link-local
      (a === 172 && b >= 16 && b <= 31) || // private
      (a === 192 && b === 0 && c === 0) || // 192.0.0.0/24
      (a === 192 && b === 168) || // private
      a >= 224 // multicast and reserved
    );
  }
  if (!addr.includes(':')) return false;
  const groups = parseIpv6(addr);
  if (!groups) return true;
  // Unspecified (::) and loopback (::1).
  if (groups.slice(0, 7).every((n) => n === 0) && (groups[7] === 0 || groups[7] === 1)) return true;
  // Unique-local (fc00::/7), link-local (fe80::/10), multicast (ff00::/8).
  if ((groups[0] & 0xfe00) === 0xfc00) return true;
  if ((groups[0] & 0xffc0) === 0xfe80) return true;
  if ((groups[0] & 0xff00) === 0xff00) return true;
  // IPv4-mapped (::ffff:a.b.c.d) and IPv4-compatible (::a.b.c.d) addresses.
  if (groups.slice(0, 5).every((n) => n === 0) && (groups[5] === 0xffff || groups[5] === 0)) {
    const embedded = `${groups[6] >> 8}.${groups[6] & 0xff}.${groups[7] >> 8}.${groups[7] & 0xff}`;
    return isBlockedIp(embedded);
  }
  return false;
}

function validateIcsUrl(url: string): URL {
  if (!/^https:\/\//i.test(url)) {
    throw new IcsFetchError('invalid-argument', 'A full https:// URL is required.');
  }
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new IcsFetchError('invalid-argument', 'A valid https:// URL is required.');
  }
  if (parsed.username || parsed.password) {
    throw new IcsFetchError('invalid-argument', 'URLs with credentials are not allowed.');
  }
  if (parsed.port && parsed.port !== '443' && parsed.port !== '80') {
    throw new IcsFetchError('invalid-argument', 'URL port is not allowed.');
  }
  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (hostname === 'localhost' || hostname.endsWith('.localhost')) {
    throw new IcsFetchError('invalid-argument', 'URL host is not allowed.');
  }
  const bare = hostname.startsWith('[') && hostname.endsWith(']') ? hostname.slice(1, -1) : hostname;
  const isV4Literal = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.test(bare);
  if ((isV4Literal || isIP(bare) === 6) && isBlockedIp(bare)) {
    throw new IcsFetchError('invalid-argument', 'URL host is not allowed.');
  }
  return parsed;
}

function pinnedLookup(address: string, family: number): LookupFunction {
  return (_hostname, options, callback) => {
    if (options.all) {
      callback(null, [{ address, family }]);
    } else {
      callback(null, address, family);
    }
  };
}

async function pinResolution(url: URL, resolveHost: IcsResolveHost): Promise<LookupFunction | undefined> {
  const hostname = url.hostname.toLowerCase().replace(/\.$/, '').replace(/^\[|\]$/g, '');
  // IP literals were already checked in validateIcsUrl and connect directly.
  if (isIP(hostname) !== 0) return undefined;
  let addresses: IcsLookupAddress[];
  try {
    addresses = await resolveHost(hostname);
  } catch {
    throw new IcsFetchError('invalid-argument', 'URL host could not be resolved.');
  }
  if (addresses.length === 0 || addresses.some((a) => isBlockedIp(a.address))) {
    throw new IcsFetchError('invalid-argument', 'URL host is not allowed.');
  }
  return pinnedLookup(addresses[0].address, addresses[0].family);
}

function defaultRequest(
  url: URL,
  options: { lookup?: LookupFunction; signal: AbortSignal },
): Promise<IcsHttpResponse> {
  return new Promise((resolve, reject) => {
    const req = httpsRequest(
      url,
      { method: 'GET', lookup: options.lookup, signal: options.signal },
      (res) => {
        resolve({
          status: res.statusCode ?? 0,
          headers: res.headers,
          body: res,
          destroy: () => res.destroy(),
        });
      },
    );
    req.on('error', reject);
    req.end();
  });
}

function headerValue(
  headers: Record<string, string | string[] | undefined>,
  name: string,
): string | undefined {
  const value = headers[name];
  return Array.isArray(value) ? value[0] : value;
}

async function readCappedBody(body: AsyncIterable<string | Uint8Array>, limit: number): Promise<string> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of body) {
    const buf = Buffer.from(chunk);
    total += buf.length;
    if (total > limit) {
      throw new IcsFetchError('failed-precondition', 'Calendar feed is too large.');
    }
    chunks.push(buf);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export async function fetchIcs(url: string, deps: IcsFetchDeps = {}): Promise<string> {
  const resolveHost = deps.resolve ?? ((hostname: string) => lookup(hostname, { all: true }));
  const request = deps.request ?? defaultRequest;
  let current = validateIcsUrl(url);
  // 10-second budget so a slow/unresponsive feed can't pin the function.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
      const pinned = await pinResolution(current, resolveHost);
      const res = await request(current, { lookup: pinned, signal: controller.signal });
      if (res.status >= 300 && res.status < 400) {
        res.destroy();
        if (hop === MAX_REDIRECTS) {
          throw new IcsFetchError('failed-precondition', 'Calendar feed redirected too many times.');
        }
        const location = headerValue(res.headers, 'location');
        if (!location) {
          throw new IcsFetchError('failed-precondition', 'Calendar feed redirect had no Location.');
        }
        let next: string;
        try {
          next = new URL(location, current).toString();
        } catch {
          throw new IcsFetchError('failed-precondition', 'Calendar feed redirected to an invalid URL.');
        }
        current = validateIcsUrl(next);
        continue;
      }
      if (res.status < 200 || res.status >= 300) {
        res.destroy();
        throw new IcsFetchError('failed-precondition', `Couldn't fetch calendar (HTTP ${res.status}).`);
      }
      const declared = Number(headerValue(res.headers, 'content-length'));
      if (Number.isFinite(declared) && declared > MAX_ICS_BYTES) {
        res.destroy();
        throw new IcsFetchError('failed-precondition', 'Calendar feed is too large.');
      }
      try {
        return await readCappedBody(res.body, MAX_ICS_BYTES);
      } catch (e) {
        res.destroy();
        throw e;
      }
    }
    throw new IcsFetchError('failed-precondition', 'Calendar feed redirected too many times.');
  } catch (e) {
    if ((e as { name?: string }).name === 'AbortError') {
      throw new IcsFetchError('deadline-exceeded', 'Calendar feed timed out (10s).');
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}