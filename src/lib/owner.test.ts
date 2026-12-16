// Guard: the owner is identified by the `owner` custom auth claim (set with
// functions/scripts/set-owner-claim.mjs), never by an email literal, because
// this repo is public. These checks keep a personal address from creeping back
// into the rules, Functions, app, or MCP Worker, and keep the owner/admin paths
// gated on a verified email.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '..', '..');

function readUtf8(rel: string): string {
  return readFileSync(join(ROOT, rel), 'utf8');
}

function filesUnder(rel: string): string[] {
  const abs = join(ROOT, rel);
  if (statSync(abs).isFile()) return [rel];
  return readdirSync(abs).flatMap((name) =>
    name === 'node_modules' || name === 'lib' ? [] : filesUnder(join(rel, name)),
  );
}

describe('owner identity', () => {
  const rules = readUtf8('firestore.rules');

  it('firestore.rules identifies the owner by a custom claim on a verified email', () => {
    const isOwner = rules.match(/function isOwner\(\)\s*\{([^}]*)\}/);
    expect(isOwner, 'firestore.rules must declare isOwner()').not.toBeNull();
    expect(isOwner![1]).toContain("request.auth.token.get('owner', false) == true");
    expect(isOwner![1]).toContain('verified()');
    expect(rules).toMatch(
      /function verified\(\)\s*\{[^}]*request\.auth\.token\.get\('email_verified', false\) == true/,
    );
  });

  it('firestore.rules requires a verified email for allowlisted admins', () => {
    const isAdmin = rules.match(/function isAdmin\(\)\s*\{(.*)\}\s*$/m);
    expect(isAdmin, 'firestore.rules must declare isAdmin()').not.toBeNull();
    expect(isAdmin![1]).toMatch(/verified\(\) && exists\(/);
  });

  it('no personal email address is hard-coded in rules, Functions, app or MCP code', () => {
    const personal = /[A-Za-z0-9._%+-]+@(gmail|googlemail|yahoo|outlook|hotmail|icloud)\.com/i;
    const scanned = [
      'firestore.rules',
      'README.md',
      'shared',
      'src',
      'functions/src',
      'functions/scripts',
      'mcp/src',
      'mcp/worker',
      'mcp/wrangler.toml',
      'mcp/README.md',
    ].flatMap(filesUnder);
    const offenders = scanned.filter((f) => personal.test(readUtf8(f)));
    expect(offenders).toEqual([]);
  });
});
