import { AuthProvider, useAuth } from './lib/auth';
import { CalendarApp } from './CalendarApp';
import { Gate } from './views/Gate';
import { AccessDenied } from './views/AccessDenied';
import { LoadingScreen } from './components/LoadingScreen';
import { TelemetryConsent } from './components/TelemetryConsent';

const Router = () => {
  const { user, role, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  if (!user || !role) return <Gate />;
  if (role === 'denied') return <AccessDenied />;
  return <CalendarApp />;
};

export default function ConfiguredApp() {
  return (
    <>
      <AuthProvider>
        <Router />
      </AuthProvider>
      <TelemetryConsent />
    </>
  );
}
