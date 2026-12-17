// Explicit opt-in for Sentry telemetry. Nothing is sent until the user
// chooses "Allow"; the choice is stored per browser.
const STORAGE_KEY = 'lattice.telemetry-consent';

export type TelemetryConsent = 'granted' | 'denied';

export function getTelemetryConsent(): TelemetryConsent | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw === 'granted' || raw === 'denied' ? raw : null;
  } catch {
    return null;
  }
}

export function setTelemetryConsent(value: TelemetryConsent): void {
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    /* ignore unavailable storage */
  }
}
