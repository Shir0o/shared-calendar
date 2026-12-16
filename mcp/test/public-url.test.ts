import { describe, expect, it } from 'vitest';
import { parsePublicUrl } from '../worker/public-url';

describe('parsePublicUrl', () => {
  it('accepts an https origin, with or without a trailing slash', () => {
    expect(parsePublicUrl('https://mcp.example.com')).toBe('https://mcp.example.com');
    expect(parsePublicUrl(' https://mcp.example.com/ ')).toBe('https://mcp.example.com');
    expect(parsePublicUrl('https://mcp.example.com:8443')).toBe('https://mcp.example.com:8443');
  });

  it('allows plain http only on loopback, for wrangler dev', () => {
    expect(parsePublicUrl('http://localhost:8787')).toBe('http://localhost:8787');
    expect(parsePublicUrl('http://127.0.0.1:8787')).toBe('http://127.0.0.1:8787');
    expect(parsePublicUrl('http://mcp.example.com')).toBeNull();
  });

  it('rejects missing, malformed, non-origin and non-https values', () => {
    for (const bad of [
      undefined,
      '',
      '   ',
      'mcp.example.com',
      'ftp://mcp.example.com',
      'https://mcp.example.com/mcp',
      'https://mcp.example.com/?x=1',
      'https://mcp.example.com/#x',
      'https://user:pass@mcp.example.com',
    ]) {
      expect(parsePublicUrl(bad), String(bad)).toBeNull();
    }
  });
});
