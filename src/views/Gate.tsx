import { useState } from 'react';
import { useAuth } from '../lib/auth';
import { Icon } from '../components/ui';
import { useInitialThemeClass } from '../components/TweaksPanel';

export const Gate = () => {
  const { signInMember, signInGoogle } = useAuth();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ source: 'password' | 'google'; message: string } | null>(null);
  const themeClass = useInitialThemeClass();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signInMember(password);
    } catch {
      setError({ source: 'password', message: 'Incorrect password.' });
      setBusy(false);
    }
  };

  const google = async () => {
    if (busy) return;
    setError(null);
    try {
      await signInGoogle();
    } catch {
      setError({ source: 'google', message: 'Google sign-in failed or was cancelled.' });
    }
  };

  return (
    <main className={'app ' + themeClass + ' density-default gate-screen'} style={{ '--accent': 'oklch(0.5 0.18 265)', '--accent-soft': 'oklch(0.95 0.04 265)', '--accent-h': 265 } as React.CSSProperties}>
      <div className="gate-card">
        <div className="gate-brand">
          <div className="brand-mark" style={{ background: 'var(--accent)' }}>
            <span className="brand-glyph" />
          </div>
          <div>
            <h1 className="brand-name">Lattice</h1>
            <div className="brand-sub mono">shared · calendar</div>
          </div>
        </div>

        <p className="gate-lead">A shared event calendar. Enter the team password to view and add events.</p>

        <form onSubmit={submit} className="gate-form">
          <input type="text" name="username" autoComplete="username" value="team" readOnly tabIndex={-1} aria-hidden="true" className="sr-only" />
          <label htmlFor="gate-password" className="modal-label">Team password</label>
          <div className="gate-pw-wrap">
            <input
              id="gate-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              className="modal-input mono"
              value={password}
              autoComplete="current-password"
              autoFocus
              aria-invalid={error?.source === 'password' ? true : undefined}
              aria-describedby={error?.source === 'password' ? 'gate-error' : undefined}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(null);
              }}
              placeholder="Enter team password"
            />
            <button
              type="button"
              className="gate-pw-toggle"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              <Icon name={showPassword ? 'eyeOff' : 'eye'} size={16} />
            </button>
          </div>
          {error?.source === 'password' && (
            <div id="gate-error" className="gate-error" role="alert">{error.message}</div>
          )}
          <button type="submit" className="btn btn-primary gate-submit" disabled={busy || !password} aria-busy={busy || undefined}>
            <Icon name="lock" size={12} />
            <span>{busy ? 'Unlocking…' : 'Enter calendar'}</span>
          </button>
        </form>

        <div className="gate-divider mono">or</div>

        <button
          type="button"
          className="btn btn-ghost gate-google"
          onClick={google}
          disabled={busy}
          aria-describedby={error?.source === 'google' ? 'gate-error' : undefined}
        >
          <Icon name="google" size={15} />
          <span>Sign in as admin with Google</span>
        </button>

        {error?.source === 'google' && (
          <div id="gate-error" className="gate-error" role="alert">{error.message}</div>
        )}
      </div>
    </main>
  );
};
