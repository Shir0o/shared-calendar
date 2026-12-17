import { afterEach, describe, expect, it, vi } from 'vitest';
import { getTelemetryConsent, setTelemetryConsent } from './consent';

function stubStorage(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  });
  return store;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('telemetry consent', () => {
  it('defaults to undecided when nothing is stored', () => {
    stubStorage();
    expect(getTelemetryConsent()).toBeNull();
  });

  it('persists a grant or decline', () => {
    const store = stubStorage();

    setTelemetryConsent('granted');
    expect(store.get('lattice.telemetry-consent')).toBe('granted');
    expect(getTelemetryConsent()).toBe('granted');

    setTelemetryConsent('denied');
    expect(store.get('lattice.telemetry-consent')).toBe('denied');
    expect(getTelemetryConsent()).toBe('denied');
  });

  it('treats unusable storage as undecided instead of throwing', () => {
    stubStorage({ 'lattice.telemetry-consent': 'maybe' });
    expect(getTelemetryConsent()).toBeNull();

    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    });
    expect(getTelemetryConsent()).toBeNull();
    expect(() => setTelemetryConsent('denied')).not.toThrow();
  });
});
