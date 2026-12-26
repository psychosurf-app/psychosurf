// Sends one test letter, to check the mailbox settings in .env.
// Run on the server: npm run mail-test -- your@mail.ru

import { createMailer } from './mailer.js';

const to = process.argv[2];
const mailer = createMailer();
if (!to) {
  console.error('Usage: npm run mail-test -- your@mail.ru');
  process.exitCode = 1;
} else if (!mailer) {
  console.error('SMTP_USER or SMTP_PASS is not set');
  process.exitCode = 1;
} else {
  try {
    await mailer.sendCode(to, '123456');
    console.log(`Sent to ${to}. Check the inbox and the spam folder.`);
  } catch (error) {
    console.error(`Not sent: ${error.message}`);
    process.exitCode = 1;
  }
}
