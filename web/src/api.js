// The app's link to our server (release 2).
//
// Three kinds of builds:
// - the site psychosurf.ru (npm run build:site, VITE_SITE=1): the server is at
//   the same address, the person logs in by e-mail and the browser sends the
//   login cookie by itself (server/src/sessions.js);
// - Telegram with a server (VITE_API_URL=https://…): the person is known by
//   Telegram's signed initData;
// - neither (today's test builds): works without a server, as before.

import { isInTelegram, getInitData } from './telegram.js';

export const SITE_MODE = import.meta.env?.VITE_SITE === '1';
export const API_URL = SITE_MODE ? '' : (import.meta.env?.VITE_API_URL ?? '').replace(/\/$/, '');
export const SERVER_MODE = SITE_MODE || (Boolean(API_URL) && isInTelegram);

// Throws an Error with `status` (HTTP code, undefined = no connection) and
// `data` (the server's answer), so a screen can say what exactly went wrong.
async function request(method, path, body) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(SITE_MODE ? {} : { authorization: `tma ${getInitData()}` }),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error(`${method} ${path}: ${res.status}`), { status: res.status, data });
  return data;
}

export const apiGet = (path) => request('GET', path);
export const apiDelete = (path, body) => request('DELETE', path, body);
export const apiPost = (path, body) => request('POST', path, body);
