#!/usr/bin/env node
// One-time owner setup: grant (or revoke) the `owner: true` custom auth claim.
//
// firestore.rules and the Cloud Functions identify the owner by this claim
// instead of a hard-coded email, so the owner's address never lives in the repo.
//
// Usage (from the repo root, after `npm --prefix functions ci`):
//   node functions/scripts/set-owner-claim.mjs <owner-email> [--revoke] [--project <id>]
//
// Credentials: Application Default Credentials for an account allowed to manage
// Firebase Auth users, e.g. `gcloud auth application-default login` as a project
// owner, or GOOGLE_APPLICATION_CREDENTIALS pointing at a service-account key with
// the "Firebase Authentication Admin" role.
//
// The owner must have signed in with Google at least once (so the user exists and
// its email is verified), and must sign out and back in afterwards so the new ID
// token carries the claim.
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const args = process.argv.slice(2);
const revoke = args.includes('--revoke');
const projectFlag = args.indexOf('--project');
const projectId =
  (projectFlag >= 0 ? args[projectFlag + 1] : undefined) || process.env.GOOGLE_CLOUD_PROJECT || 'cisa-cal';
const email = args.find((a, i) => !a.startsWith('--') && (projectFlag < 0 || i !== projectFlag + 1));

if (!email) {
  console.error('Usage: node functions/scripts/set-owner-claim.mjs <owner-email> [--revoke] [--project <id>]');
  process.exit(2);
}

initializeApp({ projectId });
const auth = getAuth();

const user = await auth.getUserByEmail(email.trim().toLowerCase());
if (!revoke && !user.emailVerified) {
  console.error('Refusing: that account has no verified email. Sign in with Google once, then retry.');
  process.exit(1);
}

const claims = { ...(user.customClaims ?? {}) };
if (revoke) delete claims.owner;
else claims.owner = true;
await auth.setCustomUserClaims(user.uid, claims);
// Make a revocation take effect now rather than when the current token expires.
if (revoke) await auth.revokeRefreshTokens(user.uid);

console.log(`${revoke ? 'Revoked' : 'Granted'} owner claim for uid ${user.uid} in project ${projectId}.`);
console.log('Sign out and back in so the new ID token carries the change.');
