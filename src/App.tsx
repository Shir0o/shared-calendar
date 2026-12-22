import { lazy, Suspense } from 'react';
import { LoadingScreen } from './components/LoadingScreen';
import { useInitialThemeClass } from './components/TweaksPanel';

const ConfiguredApp = lazy(() => import('./ConfiguredApp'));

const ConfigMissing = () => {
  const themeClass = useInitialThemeClass();
  return (
    <main
      className={'app ' + themeClass + ' density-default gate-screen'}
      style={{ '--accent': 'oklch(0.5 0.18 265)', '--accent-soft': 'oklch(0.95 0.04 265)', '--accent-h': 265 } as React.CSSProperties}
    >
      <div className="gate-card">
        <div className="gate-brand">
          <div className="brand-mark" style={{ background: 'var(--accent)' }}>
            <span className="brand-glyph" />
          </div>
          <div>
            <div className="brand-name">Lattice</div>
            <div className="brand-sub mono">shared · calendar</div>
          </div>
        </div>
        <h1 className="gate-config-title">Firebase not configured</h1>
        <p className="gate-lead">
          Set <code className="gate-code">VITE_FIREBASE_API_KEY</code> and{' '}
          <code className="gate-code">VITE_FIREBASE_APP_ID</code> in{' '}
          <code className="gate-code">.env.local</code> (see{' '}
          <code className="gate-code">.env.example</code>), then restart the dev server.
        </p>
      </div>
    </main>
  );
};

export default function App() {
  if (!import.meta.env.VITE_FIREBASE_API_KEY || !import.meta.env.VITE_FIREBASE_APP_ID) {
    return <ConfigMissing />;
  }
  return (
    <Suspense fallback={<LoadingScreen />}>
      <ConfiguredApp />
    </Suspense>
  );
}
