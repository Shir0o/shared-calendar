// Guard: the owner is identified by the `owner` custom auth claim (set with
// functions/scripts/set-owner-claim.mjs), never by an email literal, because
// this repo is public. These checks keep a personal address from creeping back
// into any tracked file, and keep the owner/admin paths gated on a verified email.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '..', '..');

function readUtf8(rel: string): string {
  return readFileSync(join(ROOT, rel), 'utf8');
}

// Every tracked file, as git sees it (CI checks out a full working tree).
function trackedFiles(): string[] {
  return execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' })
    .split('\0')
    .filter(Boolean);
}

// A published privacy policy may name a contact address on purpose; only
// lines that say "contact" inside a file whose path mentions "privacy" are exempt.
function isPrivacyContactLine(file: string, line: string): boolean {
  return /privacy/i.test(file) && /contact/i.test(line);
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

  it('scopes admin-list reads to the owner or the matching signed-in user', () => {
    const block = rules.match(/match \/admins\/\{id\}\s*\{([\s\S]*?)\}/);
    expect(block, 'firestore.rules must declare the /admins/{id} match').not.toBeNull();
    expect(block![1]).toMatch(/allow read:\s*if isOwner\(\) \|\| \(verified\(\) && id == emailKey\(\)\);/);
    expect(block![1]).toMatch(/allow write:\s*if isOwner\(\);/);
  });

  it('no personal email address is hard-coded in any tracked file', () => {
    const personal = /[A-Za-z0-9._%+-]+@(gmail|googlemail|yahoo|outlook|hotmail|icloud)\.com/i;
    const offenders: string[] = [];
    for (const file of trackedFiles()) {
      const buf = readFileSync(join(ROOT, file));
      if (buf.includes(0)) continue; // binary
      buf
        .toString('utf8')
        .split('\n')
        .forEach((line, i) => {
          if (personal.test(line) && !isPrivacyContactLine(file, line)) offenders.push(`${file}:${i + 1}`);
        });
    }
    expect(offenders).toEqual([]);
  });
});
