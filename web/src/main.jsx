import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import SiteStart from './SiteStart.jsx';
import { SITE_MODE } from './api.js';
import SaveNotice from './components/SaveNotice.jsx';
import { initTelegram } from './telegram.js';
import { watchKeyboard } from './lib/keyboard.js';

initTelegram();
watchKeyboard();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {SITE_MODE ? <SiteStart /> : <App />}
    <SaveNotice />
  </StrictMode>,
);
