/* ================================================================
   API-клиент: запросы к бэкенду с JWT и обработкой прав доступа
   ================================================================ */
const API_BASE = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ? 'http://localhost:5000/api'
  : '/api';

let token = localStorage.getItem('cj_token') || '';

function setToken(t) {
  token = t;
  if (t) localStorage.setItem('cj_token', t);
  else localStorage.removeItem('cj_token');
}
api.setToken = setToken;
window.api = api;

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method, headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401) {
    setToken('');
    if (window.authUI) window.authUI.showLogin();
    throw new Error('Требуется авторизация');
  }
  if (res.status === 403) throw new Error('Недостаточно прав доступа');
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Ошибка ${res.status}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  // auth
  activate: (data) => request('/auth/activate', { method: 'POST', body: data, auth: false }),
  login: (data) => request('/auth/login', { method: 'POST', body: data, auth: false }),
  me: () => request('/auth/me'),
  genCodes: (data) => request('/auth/admin/activation-codes', { method: 'POST', body: data }),

  // cadets
  cadetsList: (q) => request('/cadets' + (q ? '?' + new URLSearchParams(q).toString() : '')),
  cadetGet: (id) => request(`/cadets/${id}`),
  cadetCreate: (data) => request('/cadets', { method: 'POST', body: data }),
  cadetUpdate: (id, data) => request(`/cadets/${id}`, { method: 'PUT', body: data }),
  cadetDelete: (id) => request(`/cadets/${id}`, { method: 'DELETE' }),

  // grades
  gradesList: (q) => request('/grades' + (q ? '?' + new URLSearchParams(q).toString() : '')),
  gradeCreate: (data) => request('/grades', { method: 'POST', body: data }),
  gradeUpdate: (id, data) => request(`/grades/${id}`, { method: 'PUT', body: data }),
  gradeDelete: (id) => request(`/grades/${id}`, { method: 'DELETE' }),

  // tasks
  tasksList: (q) => request('/tasks' + (q ? '?' + new URLSearchParams(q).toString() : '')),
  taskCreate: (data) => request('/tasks', { method: 'POST', body: data }),
  taskUpdate: (id, data) => request(`/tasks/${id}`, { method: 'PUT', body: data }),
  taskDelete: (id) => request(`/tasks/${id}`, { method: 'DELETE' }),
  taskComplete: (id, data) => request(`/tasks/${id}/complete`, { method: 'POST', body: data }),
  taskCompletions: (q) => request('/tasks/completions' + (q ? '?' + new URLSearchParams(q).toString() : '')),

  // rewards
  rewardsCatalog: () => request('/rewards'),
  rewardCreate: (data) => request('/rewards', { method: 'POST', body: data }),
  rewardUpdate: (id, data) => request(`/rewards/${id}`, { method: 'PUT', body: data }),
  rewardDelete: (id) => request(`/rewards/${id}`, { method: 'DELETE' }),
  rewardExchange: (data) => request('/rewards/exchange', { method: 'POST', body: data }),
  rewardExchanges: (q) => request('/rewards/exchanges' + (q ? '?' + new URLSearchParams(q).toString() : '')),

  // punishments
  punishTypes: () => request('/punishments/types'),
  punishList: (q) => request('/punishments' + (q ? '?' + new URLSearchParams(q).toString() : '')),
  punishCreate: (data) => request('/punishments', { method: 'POST', body: data }),
  punishDelete: (id) => request(`/punishments/${id}`, { method: 'DELETE' }),

  // duties
  dutiesList: (q) => request('/duties' + (q ? '?' + new URLSearchParams(q).toString() : '')),
  dutyCreate: (data) => request('/duties', { method: 'POST', body: data }),
  dutyDelete: (id) => request(`/duties/${id}`, { method: 'DELETE' }),
  dutyComplete: (id, data) => request(`/duties/${id}/complete`, { method: 'POST', body: data }),
  dutyStats: (q) => request('/duties/stats' + (q ? '?' + new URLSearchParams(q).toString() : '')),

  // stats
  statsOverview: () => request('/stats/overview'),
  statsStars: (q) => request('/stats/stars-history' + (q ? '?' + new URLSearchParams(q).toString() : '')),
  statsByGroup: () => request('/stats/by-group'),

  // admin
  adminUsers: () => request('/admin/users'),
  adminUpdateUser: (id, data) => request(`/admin/users/${id}`, { method: 'PUT', body: data }),
  adminCodes: () => request('/admin/activation-codes'),
  adminLog: (q) => request('/admin/action-log' + (q ? '?' + new URLSearchParams(q).toString() : '')),
  adminNotifications: () => request('/admin/notifications'),
};
