import { longDate } from './period.js';
import { PLANS } from '../data/plans.js';

// What the subscription screen says at the top (I-66). `account`: answer of
// GET /api/account. Texts are drafts until Yana approves them (V-71).
export function subscriptionStatus(account, today) {
  const { subscription: s, trial, testersFree } = account;
  if (s) {
    const plan = PLANS[s.plan];
    return s.autoRenew
      ? {
          title: 'Подписка активна',
          text: `${plan.price} ${plan.per}. Следующее списание — ${longDate(s.paidUntil)}.`,
          canCancel: true,
        }
      : {
          title: 'Подписка отменена',
          text: `Списаний больше не будет. Всё открыто до ${longDate(s.paidUntil)} включительно.`,
        };
  }
  if (testersFree) {
    return { title: 'Закрытый тест', text: 'Сейчас всё открыто бесплатно, платить не нужно.' };
  }
  if (trial) {
    const enough = trial.trainings >= trial.needTrainings;
    let text;
    if (enough) text = `Всё открыто до ${longDate(trial.min)} включительно.`;
    else if (today <= trial.min) {
      text = `Всё открыто минимум до ${longDate(trial.min)}. Если к этому дню будет меньше ${trial.needTrainings} тренировок, подождём их, но не дольше ${longDate(trial.max)}.`;
    } else text = `Всё открыто, пока не запишешь ${trial.needTrainings} тренировки, но не дольше ${longDate(trial.max)}.`;
    return { title: 'Пробный период', text: `${text} Деньги сами не спишутся.` };
  }
  return {
    title: 'Подписки нет',
    text: 'Дневник, графики и первая часть каждого совета остаются бесплатными.',
  };
}
