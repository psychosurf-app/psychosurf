import { useCallback, useEffect, useState } from 'react';
import TopBar from '../components/TopBar.jsx';
import ConfirmSheet from '../components/ConfirmSheet.jsx';
import { apiGet, apiPost } from '../api.js';
import { todayIso } from '../lib/format.js';
import { longDate } from '../lib/period.js';
import { subscriptionStatus } from '../lib/subscriptionText.js';
import { PLANS } from '../data/plans.js';

// Subscription: status, price, cancel button (I-66). Cancelling here is
// required by the law of 2026-03-01: no letters to support (V-63).
// Texts are drafts until Yana approves them (V-71).
export default function Subscription({ onBack }) {
  const [account, setAccount] = useState(null);
  const [failed, setFailed] = useState(false);
  const [asking, setAsking] = useState(false);

  const load = useCallback(async () => {
    try {
      setAccount(await apiGet(`/api/account?today=${todayIso()}`));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const status = account && subscriptionStatus(account, todayIso());

  return (
    <main className="screen settings">
      <TopBar onBack={onBack} />
      <h1 className="page-title">Подписка</h1>

      {failed && !account && (
        <>
          <p className="section-hint">Не получилось загрузить. Проверь интернет-соединение и попробуй ещё раз.</p>
          <button type="button" className="btn-primary" onClick={load}>Попробовать ещё раз</button>
        </>
      )}

      {status && (
        <section className="chart-card">
          <h2>{status.title}</h2>
          <p className="page-text">{status.text}</p>
          {status.canCancel && (
            <button type="button" className="btn-outline" onClick={() => setAsking(true)}>Отменить подписку</button>
          )}
        </section>
      )}

      {account && !account.subscription && (
        <section className="chart-card">
          <h2>Что открывает подписка</h2>
          <ul className="article-list">
            <li>Полный совет спортивного психолога к каждой тренировке</li>
            <li>«Приём дня»: каждый день новый приём или цитата</li>
          </ul>
          <div className="plans">
            {Object.entries(PLANS).map(([key, p]) => (
              <div key={key} className="plan">
                <span>{p.name}</span>
                <strong>{p.price}</strong>
              </div>
            ))}
          </div>
          <p className="settings-hint plan-note">
            Продлевается сама, отменить можно здесь в любой момент. Оплата появится к запуску приложения.
          </p>
        </section>
      )}

      {asking && (
        <ConfirmSheet
          title="Отменить подписку?"
          text={`Списаний больше не будет. Всё останется открытым до ${longDate(account.subscription.paidUntil)} включительно.`}
          action="Отменить подписку"
          cancel="Оставить"
          onClose={() => setAsking(false)}
          onConfirm={async () => {
            await apiPost('/api/subscription/cancel');
            setAccount({ ...account, subscription: { ...account.subscription, autoRenew: false } });
            setAsking(false);
          }}
        />
      )}
    </main>
  );
}
