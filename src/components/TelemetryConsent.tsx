import { useState } from 'react';
import { getTelemetryConsent } from '../lib/consent';
import { grantTelemetryConsent, isTelemetryConfigured, withdrawTelemetryConsent } from '../lib/sentry';

// One-time opt-in prompt for Sentry error reporting. Renders only in a
// production build with a DSN configured and no stored choice yet.
export const TelemetryConsent = () => {
  const [pending, setPending] = useState(
    () => isTelemetryConfigured() && getTelemetryConsent() === null,
  );
  if (!pending) return null;

  const choose = (choice: 'granted' | 'denied') => {
    if (choice === 'granted') grantTelemetryConsent();
    else withdrawTelemetryConsent();
    setPending(false);
  };

  return (
    <div className="consent-banner" role="region" aria-label="Error reporting consent">
      <p>
        Send anonymous error reports to help fix crashes? URLs, emails, and form input are stripped;
        no session replay is recorded.
      </p>
      <div className="consent-actions">
        <button type="button" className="btn btn-ghost" onClick={() => choose('denied')}>
          No thanks
        </button>
        <button type="button" className="btn btn-primary" onClick={() => choose('granted')}>
          Allow
        </button>
      </div>
    </div>
  );
};
