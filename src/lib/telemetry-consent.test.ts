import * as Sentry from '@sentry/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { grantTelemetryConsent, withdrawTelemetryConsent } from './sentry';

vi.mock('@sentry/react', () => ({
  init: vi.fn(),
  close: vi.fn(),
  breadcrumbsIntegration: vi.fn((options) => ({ name: 'Breadcrumbs', options })),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('telemetry consent changes', () => {
  it('withdraws consent, closes Sentry, and can re-grant in the same session', () => {
    vi.stubEnv('PROD', 'true');
    vi.stubEnv('VITE_SENTRY_DSN', 'https://key@example.ingest.sentry.io/1');
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
    });

    withdrawTelemetryConsent();
    expect(store.get('lattice.telemetry-consent')).toBe('denied');
    expect(Sentry.close).not.toHaveBeenCalled();

    grantTelemetryConsent();
    expect(store.get('lattice.telemetry-consent')).toBe('granted');
    expect(Sentry.init).toHaveBeenCalledTimes(1);

    withdrawTelemetryConsent();
    expect(store.get('lattice.telemetry-consent')).toBe('denied');
    expect(Sentry.close).toHaveBeenCalledTimes(1);

    grantTelemetryConsent();
    expect(store.get('lattice.telemetry-consent')).toBe('granted');
    expect(Sentry.init).toHaveBeenCalledTimes(2);
  });
});
