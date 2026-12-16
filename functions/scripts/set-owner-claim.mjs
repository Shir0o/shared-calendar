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
// Firebase Auth users, e.g. a project owner:
//   gcloud auth application-default login
//   gcloud auth application-default set-quota-project <project>
// (or export GOOGLE_CLOUD_QUOTA_PROJECT=<project>; user ADC without a quota
// project is rejected by the Identity Toolkit API), or GOOGLE_APPLICATION_CREDENTIALS
// pointing at a service-account key with the "Firebase Authentication Admin" role.
//
// The owner must have signed in with Google at least once (so the user exists and
// its email is verified), and must sign out and back in afterwards so the new ID
// token carries the claim.
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const USAGE = 'Usage: node functions/scripts/set-owner-claim.mjs <owner-email> [--revoke] [--project <id>]';

function fail(message, code = 2) {
  console.error(message);
  process.exit(code);
}

let revoke = false;
let projectId = process.env.GOOGLE_CLOUD_PROJECT || 'cisa-cal';
let email;
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--revoke') revoke = true;
  else if (arg === '--project') {
    const value = args[++i];
    if (!value || value.startsWith('--')) fail(`--project needs a value.\n${USAGE}`);
    projectId = value;
  } else if (arg.startsWith('--')) fail(`Unknown option: ${arg}\n${USAGE}`);
  else if (email) fail(`Unexpected argument: ${arg}\n${USAGE}`);
  else email = arg;
}
if (!email) fail(USAGE);

initializeApp({ projectId });
const auth = getAuth();

let user;
try {
  user = await auth.getUserByEmail(email.trim().toLowerCase());
} catch (e) {
  if (e?.code === 'auth/user-not-found') {
    fail(`No Firebase Auth user with that email in project ${projectId}. Sign in to the app with Google once, then retry.`, 1);
  }
  throw e;
}
if (!revoke && !user.emailVerified) {
  fail('Refusing: that account has no verified email. Sign in with Google once, then retry.', 1);
}

const claims = { ...(user.customClaims ?? {}) };
if (revoke) delete claims.owner;
else claims.owner = true;
await auth.setCustomUserClaims(user.uid, claims);
// Revoking refresh tokens stops new ID tokens from being minted, but ID tokens
// already issued stay valid until they expire (up to 1 hour), and the rules and
// Functions accept them until then.
if (revoke) await auth.revokeRefreshTokens(user.uid);

console.log(`${revoke ? 'Revoked' : 'Granted'} owner claim for uid ${user.uid} in project ${projectId}.`);
if (revoke) {
  console.log('Note: ID tokens already issued stay valid until they expire, so owner access can last up to about 1 hour more.');
} else {
  console.log('Sign out and back in so the new ID token carries the change.');
}
