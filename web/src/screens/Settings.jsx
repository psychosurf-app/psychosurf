import { useState } from 'react';
import TopBar from '../components/TopBar.jsx';
import ConfirmSheet from '../components/ConfirmSheet.jsx';
import { apiDelete } from '../api.js';
import { SUPPORT_EMAIL } from '../data/plans.js';
import { DEFAULT_NAME, NAME_LIMIT, cleanName } from '../lib/name.js';

const Row = ({ title, onClick, href }) => {
  const inside = (
    <>
      <span className="article-card-title">{title}</span>
      <span className="row-arrow" aria-hidden="true">
        ›
      </span>
    </>
  );
  return href ? (
    <a className="article-card settings-row" href={href}>{inside}</a>
  ) : (
    <button type="button" className="article-card settings-row" onClick={onClick}>{inside}</button>
  );
};

// Settings: the name to greet by (V-18, I-26) and "О приложении" (V-8).
// Only on the site (onLogout given): subscription, documents, contact,
// home screen, logout and account deletion (I-61, I-66).
export default function Settings({
  displayName,
  onSaveName,
  onAbout,
  onInstall,
  onLogout,
  onDeleted,
  onDocuments,
  onSubscription,
  onBack,
}) {
  const [deleting, setDeleting] = useState(false);
  const [value, setValue] = useState(displayName ?? '');
  const changed = cleanName(value) !== (displayName ?? '');

  return (
    <main className="screen settings">
      <TopBar onBack={onBack} />
      <h1 className="page-title">Настройки</h1>

      <section className="chart-card">
        <label className="settings-label" htmlFor="display-name">
          Как тебя называть
        </label>
        <input
          id="display-name"
          className="settings-input"
          type="text"
          value={value}
          maxLength={NAME_LIMIT}
          placeholder={DEFAULT_NAME}
          autoComplete="given-name"
          enterKeyHint="done"
          onChange={(e) => setValue(e.target.value)}
        />
        <p className="settings-hint">Можно оставить пустым — тогда ты для нас {DEFAULT_NAME}.</p>
        <button
          type="button"
          className="btn-primary"
          disabled={!changed}
          onClick={() => onSaveName(cleanName(value))}
        >
          Сохранить
        </button>
      </section>

      {onLogout && (
        <>
          <Row title="Подписка" onClick={onSubscription} />
          <Row title="Как добавить на экран «Домой»" onClick={onInstall} />
          <Row title="Документы" onClick={onDocuments} />
          <Row title="Написать нам" href={`mailto:${SUPPORT_EMAIL}`} />
        </>
      )}
      <Row title="О приложении" onClick={onAbout} />

      {onLogout && (
        <>
          <p className="settings-mail">Почта для связи: {SUPPORT_EMAIL}</p>
          <button type="button" className="btn-link" onClick={onLogout}>
            Выйти
          </button>
          <button type="button" className="link-sm settings-delete" onClick={() => setDeleting(true)}>
            Удалить аккаунт и данные
          </button>
        </>
      )}

      {deleting && (
        <ConfirmSheet
          title="Удалить аккаунт и данные?"
          text="Удалим всё: дневники, тренировки, заметки и почту. Подписка тоже прекратится, списаний больше не будет. Вернуть ничего нельзя. Резервные копии сотрутся сами за 14 дней."
          action="Удалить навсегда"
          cancel="Оставить"
          onClose={() => setDeleting(false)}
          onConfirm={async () => {
            await apiDelete('/api/account', { confirm: true });
            onDeleted();
          }}
        />
      )}
    </main>
  );
}
