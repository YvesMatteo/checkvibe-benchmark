export async function api(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  if (res.status === 401) {
    window.location.href = '/login';
    return null;
  }
  return res.status === 204 ? null : res.json();
}

export const isLoggedIn = () => document.cookie.includes('shiftly.sid=');
