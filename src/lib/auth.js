async function request(action, options = {}) {
  const response = await fetch(`/api/auth?action=${action}`, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? 'Erro de autenticação.');
  return data;
}

function post(action, body = {}) {
  return request(action, { method: 'POST', body: JSON.stringify(body) });
}

export function fetchCurrentUser() {
  return request('me').then((data) => data.user);
}

export function login(username, password) {
  return post('login', { username, password }).then((data) => data.user);
}

export function logout() {
  return post('logout');
}

export function changePassword(currentPassword, newPassword) {
  return post('change-password', { currentPassword, newPassword }).then((data) => data.user);
}

export function listUsers() {
  return request('list-users').then((data) => data.users);
}

export function createUser(username) {
  return post('create-user', { username }).then((data) => data.user);
}

export function resetPassword(username) {
  return post('reset-password', { username }).then((data) => data.user);
}

export function toggleActive(username, active) {
  return post('toggle-active', { username, active }).then((data) => data.user);
}

export function deleteUser(username) {
  return post('delete-user', { username });
}
