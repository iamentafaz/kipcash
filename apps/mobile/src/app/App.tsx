import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthScreen } from '../components/AuthScreen';
import { FinanceHome } from '../components/FinanceHome';
import { LoadingScreen } from '../components/LoadingScreen';
import { supabase } from '../lib/supabase';
const AppContent = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  if (!authReady) {
    return <LoadingScreen label="Loading KipCash…" />;
  }

  return session ? (
    <FinanceHome session={session} onSignOut={() => void supabase?.auth.signOut()} />
  ) : (
    <AuthScreen />
  );
};

export const App = () => (
  <SafeAreaProvider>
    <AppContent />
  </SafeAreaProvider>
);

export default App;
