// Stores data on our server (release 2, step 3). Same five functions as the
// other adapters, so screens don't change (R-33).
//
// Who the person is: on the site, the browser adds the login cookie itself; in
// Telegram, every request carries Telegram's signed initData. No passwords.

export function createServerAdapter({ apiUrl, initData, fetchImpl = fetch }) {
  const base = apiUrl.replace(/\/$/, '');

  async function request(method, path, body) {
    const res = await fetchImpl(`${base}${path}`, {
      method,
      headers: {
        ...(initData ? { authorization: `tma ${initData}` } : {}),
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`${method} ${path}: ${res.status}`);
    return res.json();
  }

  return {
    load: () => request('GET', '/api/data'),
    saveProfile: (profile) => request('PUT', '/api/profile', profile),
    saveDiaries: (list) => request('PUT', '/api/diaries', list),
    saveEntry: (entry) => request('PUT', `/api/entries/${entry.id}`, entry),
    deleteEntry: (id) => request('DELETE', `/api/entries/${id}`),
  };
}
