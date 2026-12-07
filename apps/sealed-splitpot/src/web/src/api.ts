let accessToken: string | null = null;

export const stripePublishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string;

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}), ...init.headers },
  });
  if (res.status === 401 && path !== '/api/auth/refresh') {
    const r = await fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' });
    if (r.ok) {
      accessToken = (await r.json()).access_token;
      return request(path, init);
    }
  }
  if (!res.ok) throw new Error((await res.json()).error ?? res.statusText);
  return res.json();
}

export const api = {
  login: async (email: string, password: string) => {
    const r = await request<{ access_token: string }>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    accessToken = r.access_token;
    return r;
  },
  me: () => request('/api/me'),
  updateMe: (patch: Record<string, unknown>) => request('/api/me', { method: 'PATCH', body: JSON.stringify(patch) }),
  groups: () => request('/api/groups'),
  searchGroup: (id: number, q: string) => request(`/api/groups/${id}/expenses?q=${encodeURIComponent(q)}`),
  expense: (id: number) => request(`/api/expenses/${id}`),
  trip: (slug: string) => request(`/api/public/trips/${slug}`),
  tripExpenses: (slug: string, q = '') => request(`/api/public/trips/${slug}/expenses?q=${encodeURIComponent(q)}`),
  adminUsers: () => request('/api/admin/users'),
};
