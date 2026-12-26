import logo from '../assets/logo.png';
import raccoonPeek from '../assets/raccoon-peek.png';
import WaveDecor from '../components/WaveDecor.jsx';

// Welcome screen, mockup G-2 v2 (idea I-10).
// onLogin: only on the site, a second button for people who already have a diary (G-36 v2).
export default function Welcome({ onStart, onLogin, onHowItWorks }) {
  return (
    <main className="screen welcome">
      <img className="welcome-logo" src={logo} alt="Психосёрф" />

      <WaveDecor />

      <ul className="legend">
        <li><span className="dot" style={{ background: 'var(--teal)' }} />Сёрфинг</li>
        <li><span className="dot" style={{ background: 'var(--orange)' }} />Бег</li>
        <li><span className="dot" style={{ background: 'var(--purple)' }} />Йога</li>
        <li className="legend-any">+ любой твой спорт</li>
      </ul>

      <h1 className="welcome-title">
        Твоя <span className="accent">волна</span> эмоций<br />и мотивации
      </h1>
      <p className="welcome-subtitle">Дневник в графиках для тех, кто живёт в движении</p>

      <div className="welcome-actions">
        <img className="raccoon-peek" src={raccoonPeek} alt="" />
        <button type="button" className="btn-primary" onClick={onStart}>
          Начать дневник
        </button>
        {onLogin && (
          <button type="button" className="btn-outline" onClick={onLogin}>
            Войти в мой дневник
          </button>
        )}
        <button type="button" className="btn-link" onClick={onHowItWorks}>
          Как это работает
        </button>
        {/* One-line disclaimer, text by Yana (V-34, 2026-11-03). */}
        <p className="welcome-disclaimer">
          Психосёрф не ставит диагнозов и не заменяет консультацию специалиста.
        </p>
        {/* The site must show the price, the documents and the contacts before login (V-63). */}
        {onLogin && (
          <p className="welcome-legal">
            <a href="/contacts">Цена и контакты</a> · <a href="/terms">Соглашение</a> · <a href="/privacy">Политика</a>
          </p>
        )}
      </div>
    </main>
  );
}
