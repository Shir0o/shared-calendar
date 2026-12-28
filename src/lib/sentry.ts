// Sentry error monitoring, kept inside Sentry's free plan.
// - Runs only in production builds with VITE_SENTRY_DSN set and after the user
//   has explicitly opted in, so local dev never uses quota and nothing is sent
//   pre-consent (CIPA).
// - No session replay or performance tracing (AGENTS.md §6); emails, IPs,
//   query strings, DOM breadcrumbs and sensitive fields are stripped from
//   errors, breadcrumbs and transactions.
import * as Sentry from '@sentry/react';
import { getTelemetryConsent, setTelemetryConsent } from './consent';

// Background Google traffic (auth, Firestore long-poll) makes slow, noisy
// spans that tell us nothing about the app.
const NOISY_HOSTS = /(^|\.)google\.com$|(^|\.)googleapis\.com$/;

export function isNoisyRequest(url: string): boolean {
  try {
    return NOISY_HOSTS.test(new URL(url, 'http://localhost').hostname);
  } catch {
    return false;
  }
}

export const MAX_EVENTS_PER_SESSION = 20;

const SENSITIVE_EXTRA_KEY = /(email|password|secret|token|cookie|authorization|api[-_]?key|icsurl)/i;
const SENSITIVE_HEADERS = new Set(['cookie', 'authorization', 'x-api-key']);
const EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const EMAIL_GLOBAL_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/g;

function stripQueryAndHash(url: string): string {
  return url.split(/[?#]/, 1)[0];
}

function scrubText(text: string): string {
  return text.replace(/(https?:\/\/[^\s?#]+)[?#]\S*/g, '$1');
}

function scrubString(text: string): string {
  return scrubText(text).replace(EMAIL_GLOBAL_RE, '[redacted-email]');
}

function scrubUrlField(url: unknown): unknown {
  return typeof url === 'string' ? stripQueryAndHash(url) : url;
}

function scrubRecord(record: Record<string, unknown>): void {
  for (const key of Object.keys(record)) {
    if (SENSITIVE_EXTRA_KEY.test(key)) {
      delete record[key];
    } else {
      record[key] = scrubValue(record[key]);
    }
  }
}

function scrubValue(value: unknown): unknown {
  if (typeof value === 'string') return scrubString(value);
  if (Array.isArray(value)) return value.map(scrubValue);
  if (value && typeof value === 'object') {
    scrubRecord(value as Record<string, unknown>);
  }
  return value;
}

export function scrubBreadcrumb(breadcrumb: Sentry.Breadcrumb): Sentry.Breadcrumb | null {
  const category = breadcrumb.category ?? '';
  if (category === 'console' || category.startsWith('console.')) return null;
  if (category.startsWith('ui.')) {
    const serialized = `${breadcrumb.message ?? ''} ${JSON.stringify(breadcrumb.data ?? {})}`;
    if (/title=/i.test(serialized)) return null;
  }
  if (breadcrumb.message) {
    if (EMAIL_RE.test(breadcrumb.message)) return null;
    breadcrumb.message = scrubText(breadcrumb.message);
  }
  if (breadcrumb.data) {
    const data = breadcrumb.data as Record<string, unknown>;
    for (const [key, value] of Object.entries(data)) {
      if (typeof value === 'string' && EMAIL_RE.test(value)) return null;
      if (key === 'url' || key === 'from' || key === 'to') {
        data[key] = scrubUrlField(value);
      }
    }
    scrubRecord(data);
  }
  return breadcrumb;
}

function scrubEvent<T extends Sentry.Event>(event: T): T {
  if (event.message) event.message = scrubString(event.message);
  if (typeof event.transaction === 'string') event.transaction = scrubString(event.transaction);
  if (event.user) {
    delete event.user.email;
    delete event.user.username;
    delete event.user.ip_address;
  }
  if (event.request) {
    if (typeof event.request.url === 'string') {
      event.request.url = stripQueryAndHash(event.request.url);
    }
    delete event.request.cookies;
    if (event.request.headers) {
      for (const key of Object.keys(event.request.headers)) {
        if (SENSITIVE_HEADERS.has(key.toLowerCase())) {
          delete event.request.headers[key];
        }
      }
    }
    if (event.request.data !== undefined) {
      event.request.data = scrubValue(event.request.data);
    }
  }
  if (event.extra) scrubRecord(event.extra as Record<string, unknown>);
  if (event.tags) scrubRecord(event.tags as Record<string, unknown>);
  if (event.contexts) scrubRecord(event.contexts as Record<string, unknown>);
  if (event.exception?.values) {
    for (const exception of event.exception.values) {
      if (typeof exception.value === 'string') exception.value = scrubString(exception.value);
    }
  }
  if (event.spans) {
    for (const span of event.spans) {
      if (typeof span.description === 'string') span.description = scrubString(span.description);
      if (span.data) scrubRecord(span.data as Record<string, unknown>);
    }
  }
  return event;
}

export function createBeforeSend(maxEvents = MAX_EVENTS_PER_SESSION) {
  let sentCount = 0;
  return (event: Sentry.ErrorEvent): Sentry.ErrorEvent | null => {
    if (sentCount >= maxEvents) return null;
    sentCount += 1;
    return scrubEvent(event);
  };
}

export function createBeforeSendTransaction() {
  return function beforeSendTransaction<T extends Sentry.Event>(event: T): T {
    return scrubEvent(event);
  };
}

export function isTelemetryConfigured(): boolean {
  return Boolean(import.meta.env.PROD && import.meta.env.VITE_SENTRY_DSN);
}

let initialized = false;

export function initSentry(): void {
  if (initialized || !isTelemetryConfigured()) return;
  if (getTelemetryConsent() !== 'granted') return;

  Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    environment: 'production',
    integrations: [
      // Never capture DOM click/keypress targets; their attributes can expose
      // calendar event titles.
      Sentry.breadcrumbsIntegration({ dom: false }),
    ],
    beforeSend: createBeforeSend(),
    beforeSendTransaction: createBeforeSendTransaction(),
    beforeBreadcrumb: scrubBreadcrumb,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
    },
  });
  initialized = true;
}

export function grantTelemetryConsent(): void {
  setTelemetryConsent('granted');
  initSentry();
}

export function withdrawTelemetryConsent(): void {
  setTelemetryConsent('denied');
  if (!initialized) return;
  initialized = false;
  void Sentry.close();
}
