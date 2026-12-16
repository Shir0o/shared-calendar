// Validates the PUBLIC_URL Worker secret: it must be a bare https origin (no
// path, query, fragment or credentials), since it becomes the RFC 9728
// resource identifier. Plain http is allowed only for loopback hosts so
// `wrangler dev` works. Returns the normalized origin, or null if invalid.
export function parsePublicUrl(raw: string | undefined): string | null {
  const value = (raw ?? '').trim();
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const loopback = url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]';
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) return null;
  if (url.username || url.password || url.search || url.hash) return null;
  if (url.pathname !== '/' && url.pathname !== '') return null;
  return url.origin;
}
