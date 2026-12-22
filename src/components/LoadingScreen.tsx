import { useInitialThemeClass } from './TweaksPanel';

export const LoadingScreen = () => {
  const themeClass = useInitialThemeClass();
  return (
    <main className={'app ' + themeClass + ' density-default gate-screen'}>
      <div className="gate-card gate-loading mono" role="status" aria-live="polite">
        Loading…
      </div>
    </main>
  );
};
