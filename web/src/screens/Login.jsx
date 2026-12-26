import { useEffect, useRef, useState } from 'react';
import raccoonPeek from '../assets/raccoon-peek.png';
import logo from '../assets/logo.png';
import siteQr from '../assets/site-qr.svg';
import BackArrow from '../components/BackArrow.jsx';
import { apiPost } from '../api.js';
import { clock, isDailyLimit } from '../lib/wait.js';

const LENGTH = 6;

// Error texts are drafts until Yana approves them (V-70).
const ERRORS = {
  email: 'Проверь адрес: кажется, в нём опечатка.',
  mail: 'Не получилось отправить письмо. Попробуй ещё раз.',
  offline: 'Нет связи. Проверь интернет-соединение и попробуй ещё раз.',
  limit: 'На эту почту сегодня ушло слишком много кодов. Попробуй завтра.',
  closed: 'Сейчас идёт закрытый тест, вход открыт только тестерам. Скоро откроемся для всех.',
  code: 'Код не подошёл. Проверь цифры или получи новый.',
};

function sendError(error) {
  if (error.status === 400) return ERRORS.email;
  if (error.data?.error === 'closed_test') return ERRORS.closed;
  if (error.status === undefined) return ERRORS.offline;
  return ERRORS.mail;
}

// Login by e-mail with a code (I-61, mockup G-36 v2, screens 2 and 3).
export default function Login({ onBack, onDone }) {
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState(null); // the address the code went to, null = first step
  const [code, setCode] = useState('');
  const [resendAt, setResendAt] = useState(0); // time in ms
  const [left, setLeft] = useState(0); // seconds until a new code
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const codeInput = useRef(null);

  // Counts from the clock, not by ticks: a phone pauses the page while the person reads mail.
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.ceil((resendAt - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [resendAt]);

  async function sendCode(address) {
    setBusy(true);
    setError('');
    const opened = (resendIn) => {
      setResendAt(Date.now() + resendIn * 1000);
      setCode('');
      setSentTo(address);
    };
    try {
      opened((await apiPost('/api/login/code', { email: address })).resendIn);
    } catch (e) {
      if (e.status === 429 && isDailyLimit(e.data.resendIn)) setError(ERRORS.limit);
      // Sent less than a minute ago: that letter still works, so just open the code step.
      else if (e.status === 429) opened(e.data.resendIn);
      else setError(sendError(e));
    } finally {
      setBusy(false);
    }
  }

  async function checkCode(value) {
    setBusy(true);
    setError('');
    try {
      await apiPost('/api/login/check', { email: sentTo, code: value });
      await onDone();
    } catch (e) {
      setBusy(false);
      setCode('');
      setError(e.status === 400 ? ERRORS.code : ERRORS.offline);
      codeInput.current?.focus();
    }
  }

  if (sentTo === null) {
    return (
      <main className="screen start login">
        <div className="login-main">
          <BackArrow onBack={onBack} />
          <img className="login-logo" src={logo} alt="Психосёрф" />
          <h1 className="page-title">Сохраним твой дневник</h1>
          <p className="page-text">
            Почта нужна только для входа: пришлём на неё код, без паролей. Так твой дневник не
            потеряется, даже если сменишь телефон.
          </p>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy) sendCode(email.trim());
            }}
          >
            <input
              className="login-input"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="твоя@почта.ru"
              aria-label="Почта"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button type="submit" className="btn-primary" disabled={busy}>
              Получить код
            </button>
          </form>
          {error && <p className="login-error" role="alert">{error}</p>}
        </div>
        <aside className="login-qr">
          <img src={siteQr} alt="QR-код psychosurf.ru" />
          <p className="login-qr-title">Удобнее с телефона</p>
          <p>Наведи камеру на код — Психосёрф откроется на телефоне. Записи будут одни и те же везде.</p>
        </aside>
        <img className="start-raccoon" src={raccoonPeek} alt="" />
      </main>
    );
  }

  return (
    <main className="screen start">
      <BackArrow onBack={() => { setSentTo(null); setError(''); }} />
      <h1 className="page-title">Проверь почту</h1>
      <p className="page-text">
        Мы отправили код на <b className="login-address">{sentTo}</b>. Введи его здесь.
      </p>

      {/* One real field over six boxes: the phone can suggest the code, paste works too. */}
      <div className="code-field">
        <input
          ref={codeInput}
          className="code-input"
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-label="Код из письма, 6 цифр"
          autoFocus
          value={code}
          readOnly={busy}
          onChange={(e) => {
            const value = e.target.value.replace(/\D/g, '').slice(0, LENGTH);
            setCode(value);
            if (value.length === LENGTH) checkCode(value);
          }}
        />
        {Array.from({ length: LENGTH }, (_, i) => (
          <span key={i} className={`code-box${i === code.length ? ' on' : ''}`} aria-hidden="true">
            {code[i] ?? ''}
          </span>
        ))}
      </div>

      {error && <p className="login-error" role="alert">{error}</p>}
      <p className="login-hint">Письмо не пришло? Загляни в «Спам» — иногда код прячется там.</p>
      <p className="login-hint">
        {left > 0 ? (
          <>Новый код можно получить через {clock(left)}</>
        ) : (
          <button type="button" className="text-link" disabled={busy} onClick={() => sendCode(sentTo)}>
            Получить новый код
          </button>
        )}
        {' · '}
        <button type="button" className="text-link" onClick={() => { setSentTo(null); setError(''); }}>
          Изменить почту
        </button>
      </p>
      <img className="start-raccoon" src={raccoonPeek} alt="" />
    </main>
  );
}
