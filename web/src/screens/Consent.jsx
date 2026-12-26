import { useState } from 'react';
import raccoonPeek from '../assets/raccoon-peek.png';
import BackArrow from '../components/BackArrow.jsx';
import { apiPost } from '../api.js';

const Doc = ({ href, children }) => (
  <a href={href} target="_blank" rel="noreferrer">{children}</a>
);

// Consent, shown once at the first login (I-61, mockup G-36 v2, screen 4).
// Both boxes start empty: the law wants the person to tick them.
export default function Consent({ onBack, onDone }) {
  const [terms, setTerms] = useState(false);
  const [records, setRecords] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const ready = terms && records;

  async function agree() {
    setBusy(true);
    setFailed(false);
    try {
      await apiPost('/api/consent', { terms, records });
      onDone();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <main className="screen start">
      <BackArrow onBack={onBack} />
      <h1 className="page-title">Последний шаг</h1>
      <p className="page-text">
        Твои записи видишь только ты. Чтобы мы могли их хранить и подбирать советы, нужно твоё
        согласие.
      </p>

      <label className="consent-card">
        <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
        <span>
          Мне есть 14 лет. Принимаю <Doc href="/terms">Пользовательское соглашение</Doc> и{' '}
          <Doc href="/privacy">Политику конфиденциальности</Doc>
        </span>
      </label>
      <label className="consent-card">
        <input type="checkbox" checked={records} onChange={(e) => setRecords(e.target.checked)} />
        <span>
          Даю <Doc href="/consent">согласие</Doc> на обработку моих записей об эмоциях, мотивации и
          заметок
        </span>
      </label>

      <div className="start-actions">
        <img className="raccoon-peek" src={raccoonPeek} alt="" />
        <button type="button" className="btn-primary" disabled={!ready || busy} onClick={agree}>
          Начать дневник
        </button>
        {failed ? (
          <p className="login-error" role="alert">Нет связи. Проверь интернет-соединение и попробуй ещё раз.</p>
        ) : (
          <p className="start-note">{ready ? '\u00a0' : 'Отметь оба пункта, чтобы продолжить'}</p>
        )}
      </div>
    </main>
  );
}
