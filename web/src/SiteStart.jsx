import { useCallback, useEffect, useState } from 'react';
import App from './App.jsx';
import Welcome from './screens/Welcome.jsx';
import HowItWorks from './screens/HowItWorks.jsx';
import Login from './screens/Login.jsx';
import Consent from './screens/Consent.jsx';
import Install from './screens/Install.jsx';
import { apiGet, apiPost } from './api.js';
import { isInstalled, isPhoneOrTablet } from './lib/device.js';

// Start of the site psychosurf.ru (I-61, mockup G-36 v2):
// welcome -> e-mail -> code -> consent (once) -> "на экран «Домой»" -> the app.
// Someone already logged in goes straight to the app.
export default function SiteStart() {
  const [step, setStep] = useState('loading');

  // Asks the server who this is and what is still missing.
  const check = useCallback(async () => {
    try {
      const me = await apiGet('/api/me');
      setStep(me.consent ? 'app' : 'consent');
    } catch (error) {
      setStep(error.status === 401 ? 'welcome' : 'offline');
    }
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  const logout = async () => {
    try {
      await apiPost('/api/logout');
      setStep('welcome');
    } catch {
      setStep('offline');
    }
  };

  const goWelcome = useCallback(() => setStep('welcome'), []);
  const goLogin = useCallback(() => setStep('login'), []);
  const goApp = useCallback(() => setStep('app'), []);

  if (step === 'loading') return null;

  // Texts approved by Yana (V-52).
  if (step === 'offline') {
    return (
      <main className="screen load-error">
        <h1 className="page-title">Не получилось открыть дневник</h1>
        <p className="section-hint">Проверь интернет-соединение и попробуй ещё раз. Твои записи никуда не делись.</p>
        <button type="button" className="btn-primary" onClick={check}>
          Попробовать ещё раз
        </button>
      </main>
    );
  }

  if (step === 'welcome') {
    return <Welcome onStart={goLogin} onLogin={goLogin} onHowItWorks={() => setStep('how')} />;
  }
  if (step === 'how') return <HowItWorks onBack={goWelcome} onStart={goLogin} />;
  if (step === 'login') return <Login onBack={goWelcome} onDone={check} />;
  if (step === 'consent') {
    return (
      <Consent
        onBack={logout}
        onDone={() => setStep(isPhoneOrTablet() && !isInstalled() ? 'install' : 'app')}
      />
    );
  }
  if (step === 'install') return <Install onDone={goApp} onLater={goApp} />;

  return <App firstScreen="sports" onLogout={logout} onDeleted={goWelcome} />;
}
