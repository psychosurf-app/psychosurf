// The only place that sends e-mail. Everything else calls mailer.sendCode().
// The mailbox password is only in .env on the server (R-34).

import nodemailer from 'nodemailer';

// Texts are drafts until Yana approves them (V-70).
export function codeMail(code) {
  const nice = `${code.slice(0, 3)} ${code.slice(3)}`;
  return {
    subject: `${nice} — код для входа в Психосёрф`,
    text: [
      'Салют! 🤙🏼',
      '',
      `Твой код для входа: ${nice}`,
      'Он действует 10 минут.',
      '',
      'Если ты не запрашивал код, ничего делать не нужно: без него в дневник никто не войдёт.',
      '',
      'Психосёрф',
      'https://psychosurf.ru',
    ].join('\n'),
  };
}

// Returns null if the mailbox is not set up yet: the server still starts,
// only login by e-mail answers "mail_not_set_up".
export function createMailer(env = process.env) {
  const { SMTP_USER: user, SMTP_PASS: pass } = env;
  if (!user || !pass) return null;
  const port = Number(env.SMTP_PORT || 465);
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST || 'smtp.timeweb.ru',
    port,
    secure: port === 465, // 465 = encrypted from the start
    requireTLS: port !== 465, // other ports must switch to encryption, or no sending
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  const send = (to, mail) =>
    // Timeweb requires the sender to be the mailbox itself.
    transport.sendMail({ from: { name: 'Психосёрф', address: user }, to: { name: '', address: to }, ...mail });
  return {
    sendCode: (to, code) => send(to, codeMail(code)),
  };
}
