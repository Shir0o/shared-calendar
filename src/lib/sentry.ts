// Sentry error and performance monitoring, kept inside Sentry's free plan.
// - Runs only in production builds with VITE_SENTRY_DSN set, so local dev
//   never uses quota or raises alerts.
// - No session replay (AGENTS.md §6, CIPA); emails and IPs are stripped.
import * as Sentry from '@sentry/react';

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

function stripQueryAndHash(url: string): string {
  return url.split(/[?#]/, 1)[0];
}

function scrubText(text: string): string {
  return text.replace(/(https?:\/\/[^\s?#]+)[?#]\S*/g, '$1');
}

function scrubUrlField(url: unknown): unknown {
  return typeof url === 'string' ? stripQueryAndHash(url) : url;
}

function scrubBreadcrumbData(data: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'string') {
      data[key] = scrubText(value);
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      scrubBreadcrumbData(value as Record<string, unknown>);
    }
  }
}

export function scrubBreadcrumb(breadcrumb: Sentry.Breadcrumb): Sentry.Breadcrumb | null {
  const category = breadcrumb.category ?? '';
  if (category === 'console' || category.startsWith('console.')) return null;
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
    scrubBreadcrumbData(data);
  }
  return breadcrumb;
}

export function createBeforeSend(maxEvents = MAX_EVENTS_PER_SESSION) {
  let sentCount = 0;
  return (event: Sentry.ErrorEvent): Sentry.ErrorEvent | null => {
    if (sentCount >= maxEvents) return null;
    sentCount += 1;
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
    }
    if (event.extra) {
      for (const key of Object.keys(event.extra)) {
        if (SENSITIVE_EXTRA_KEY.test(key)) {
          delete event.extra[key];
        } else if (typeof event.extra[key] === 'string') {
          event.extra[key] = scrubText(event.extra[key] as string);
        }
      }
    }
    return event;
  };
}

export function initSentry(): void {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!import.meta.env.PROD || !dsn) return;

  Sentry.init({
    dsn,
    environment: 'production',
    integrations: [
      Sentry.browserTracingIntegration({
        shouldCreateSpanForRequest: (url) => !isNoisyRequest(url),
      }),
    ],
    // 20% of page loads; a small team stays far below the 5M span free quota.
    tracesSampleRate: 0.2,
    beforeSend: createBeforeSend(),
    beforeBreadcrumb: scrubBreadcrumb,
  });
}
