import { useState } from 'react';
import icon from '../assets/app-icon.png';
import BackArrow from '../components/BackArrow.jsx';
import { isApple, isPhoneOrTablet } from '../lib/device.js';

const ShareIcon = () => (
  <svg className="install-icon" viewBox="0 0 24 24" role="img" aria-label="Поделиться">
    <path d="M12 15V3m0 0L8 7m4-4 4 4M8 10H5v11h14V10h-3" fill="none" stroke="#0a84ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const PlusIcon = () => (
  <svg className="install-icon" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />
    <path d="M12 8v8M8 12h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
const DotsIcon = () => (
  <svg className="install-icon" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" />
  </svg>
);

const STEPS = {
  apple: [
    { key: 'share', text: <>Внизу экрана нажми «Поделиться» <ShareIcon /></>, note: 'На iPad — вверху справа' },
    { key: 'home', text: <>Пролистай вниз и выбери «На экран „Домой“» <PlusIcon /></> },
    { key: 'add', text: 'Нажми «Добавить» — готово' },
  ],
  android: [
    { key: 'menu', text: <>Вверху справа нажми на три точки <DotsIcon /></> },
    { key: 'home', text: 'Выбери «Добавить на главный экран» или «Установить приложение»' },
    { key: 'add', text: 'Нажми «Установить» — готово' },
  ],
};

// "Сделай из сайта приложение" (I-61, mockup G-36 v2, screen 5).
// At the start: onDone + onLater. From the settings: onBack + onDone.
export default function Install({ onBack, onDone, onLater }) {
  const [system, setSystem] = useState(isPhoneOrTablet() && !isApple() ? 'android' : 'apple');

  return (
    <main className="screen start">
      {onBack && <BackArrow onBack={onBack} />}
      <h1 className="page-title">Сделай из сайта приложение</h1>
      <p className="page-text">
        Добавь Психосёрф на {system === 'apple' ? 'экран «Домой»' : 'главный экран'} — он будет
        открываться одним касанием, как обычное приложение.
      </p>

      <div className="segmented install-tabs">
        <button type="button" className={system === 'apple' ? 'on' : ''} aria-pressed={system === 'apple'} onClick={() => setSystem('apple')}>
          iPhone и iPad
        </button>
        <button type="button" className={system === 'android' ? 'on' : ''} aria-pressed={system === 'android'} onClick={() => setSystem('android')}>
          Android
        </button>
      </div>

      <ol className="install-steps">
        {STEPS[system].map((s, i) => (
          <li key={s.key}>
            <span className="install-num" aria-hidden="true">{i + 1}</span>
            <span>
              {s.text}
              {s.note && <small>{s.note}</small>}
            </span>
          </li>
        ))}
      </ol>

      <div className="install-preview" aria-hidden="true">
        <span><i />Фото</span>
        <span className="ours"><img src={icon} alt="" />Психосёрф</span>
        <span><i />Карты</span>
      </div>

      <div className="start-actions">
        <button type="button" className="btn-primary" onClick={onDone}>Готово</button>
        {onLater && (
          <>
            <button type="button" className="btn-link" onClick={onLater}>Сделаю позже</button>
            <p className="start-note">Инструкция всегда есть в профиле</p>
          </>
        )}
      </div>
    </main>
  );
}
