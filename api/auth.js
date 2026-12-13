import { get, put } from '@vercel/blob';
import {
  createUserRecord,
  hashPassword,
  isLocked,
  normalizeUsername,
  publicUser,
  registerFailedAttempt,
  signToken,
  validateNewPassword,
  validateUsername,
  verifyPassword,
  verifyToken,
} from './_auth-core.js';

const USERS_PATH = 'auth/users.json';
const COOKIE_NAME = 'gru_session';

function sendJson(res, status, body) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function sessionCookie(token) {
  const maxAge = token ? 12 * 60 * 60 : 0;
  return `${COOKIE_NAME}=${token ?? ''}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

function readCookie(req) {
  const header = req.headers?.cookie ?? '';
  const part = header.split(';').map((item) => item.trim())
    .find((item) => item.startsWith(`${COOKIE_NAME}=`));
  return part ? decodeURIComponent(part.slice(COOKIE_NAME.length + 1)) : null;
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString('utf8');
  return text ? JSON.parse(text) : {};
}

async function loadUsers() {
  try {
    // Sem cache: cadastro de usuários exige leitura sempre atualizada.
    const result = await get(USERS_PATH, { access: 'private', useCache: false });
    if (!result || result.statusCode !== 200) return [];
    const text = await new Response(result.stream).text();
    const parsed = JSON.parse(text);
    return Array.isArray(parsed.users) ? parsed.users : [];
  } catch (error) {
    if (error?.name === 'BlobNotFoundError') return [];
    throw error;
  }
}

async function saveUsers(users) {
  await put(USERS_PATH, JSON.stringify({ users }), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
    cacheControlMaxAge: 0,
  });
}

function findUser(users, username) {
  return users.find((user) => user.username === username) ?? null;
}

function currentUser(req, users) {
  const payload = verifyToken(readCookie(req), process.env.AUTH_SECRET);
  if (!payload) return null;
  const user = findUser(users, payload.sub);
  if (!user || user.active === false) return null;
  if ((user.tokenVersion ?? 1) !== payload.tv) return null;
  return user;
}

function requireAdmin(req, res, users) {
  const user = currentUser(req, users);
  if (!user) {
    sendJson(res, 401, { error: 'Não autenticado.' });
    return null;
  }
  if (user.role !== 'admin') {
    sendJson(res, 403, { error: 'Apenas o administrador concede acesso.' });
    return null;
  }
  return user;
}

async function handleLogin(req, res, users, body) {
  const username = normalizeUsername(body.username);
  const password = typeof body.password === 'string' ? body.password : '';
  let user = findUser(users, username);
  // Bootstrap: o primeiro acesso do admin cria o registro a partir da env.
  if (!user && users.length === 0 && username === 'admin'
    && password && password === process.env.INITIAL_PASSWORD) {
    user = createUserRecord('admin', password, 'admin');
    users.push(user);
    await saveUsers(users);
  }
  if (!user || user.active === false) {
    return sendJson(res, 401, { error: 'Usuário ou senha inválidos.' });
  }
  if (isLocked(user)) {
    return sendJson(res, 429, { error: 'Muitas tentativas. Aguarde 15 minutos e tente de novo.' });
  }
  if (!verifyPassword(password, user)) {
    registerFailedAttempt(user);
    await saveUsers(users);
    return sendJson(res, 401, { error: 'Usuário ou senha inválidos.' });
  }
  user.failedAttempts = 0;
  user.lockedUntil = null;
  user.lastLoginAt = new Date().toISOString();
  await saveUsers(users);
  res.setHeader('Set-Cookie', sessionCookie(signToken(user, process.env.AUTH_SECRET)));
  return sendJson(res, 200, { user: publicUser(user) });
}

async function handleChangePassword(req, res, users, body) {
  const user = currentUser(req, users);
  if (!user) return sendJson(res, 401, { error: 'Não autenticado.' });
  if (!verifyPassword(body.currentPassword ?? '', user)) {
    return sendJson(res, 401, { error: 'Senha atual incorreta.' });
  }
  const validation = validateNewPassword(body.newPassword, process.env.INITIAL_PASSWORD);
  if (validation.error) return sendJson(res, 400, { error: validation.error });
  const { salt, hash } = hashPassword(body.newPassword);
  user.salt = salt;
  user.hash = hash;
  user.mustChangePassword = false;
  user.tokenVersion = (user.tokenVersion ?? 1) + 1;
  await saveUsers(users);
  res.setHeader('Set-Cookie', sessionCookie(signToken(user, process.env.AUTH_SECRET)));
  return sendJson(res, 200, { user: publicUser(user) });
}

async function handleCreateUser(req, res, users, body) {
  if (!requireAdmin(req, res, users)) return undefined;
  const validation = validateUsername(body.username);
  if (validation.error) return sendJson(res, 400, { error: validation.error });
  if (findUser(users, validation.username)) {
    return sendJson(res, 409, { error: 'Este usuário já existe.' });
  }
  const user = createUserRecord(validation.username, process.env.INITIAL_PASSWORD);
  users.push(user);
  await saveUsers(users);
  return sendJson(res, 201, { user: publicUser(user) });
}

async function handleResetPassword(req, res, users, body) {
  if (!requireAdmin(req, res, users)) return undefined;
  const user = findUser(users, normalizeUsername(body.username));
  if (!user) return sendJson(res, 404, { error: 'Usuário não encontrado.' });
  const { salt, hash } = hashPassword(process.env.INITIAL_PASSWORD);
  user.salt = salt;
  user.hash = hash;
  user.mustChangePassword = true;
  user.failedAttempts = 0;
  user.lockedUntil = null;
  user.tokenVersion = (user.tokenVersion ?? 1) + 1;
  await saveUsers(users);
  return sendJson(res, 200, { user: publicUser(user) });
}

async function handleToggleActive(req, res, users, body) {
  const admin = requireAdmin(req, res, users);
  if (!admin) return undefined;
  const user = findUser(users, normalizeUsername(body.username));
  if (!user) return sendJson(res, 404, { error: 'Usuário não encontrado.' });
  if (user.username === admin.username) {
    return sendJson(res, 400, { error: 'O administrador não pode desativar o próprio acesso.' });
  }
  user.active = body.active !== false;
  user.tokenVersion = (user.tokenVersion ?? 1) + 1;
  await saveUsers(users);
  return sendJson(res, 200, { user: publicUser(user) });
}

async function handleDeleteUser(req, res, users, body) {
  const admin = requireAdmin(req, res, users);
  if (!admin) return undefined;
  const username = normalizeUsername(body.username);
  if (username === admin.username) {
    return sendJson(res, 400, { error: 'O administrador não pode excluir o próprio acesso.' });
  }
  const index = users.findIndex((user) => user.username === username);
  if (index < 0) return sendJson(res, 404, { error: 'Usuário não encontrado.' });
  users.splice(index, 1);
  await saveUsers(users);
  return sendJson(res, 200, { ok: true });
}

function handleMe(req, res, users) {
  const user = currentUser(req, users);
  if (!user) return sendJson(res, 401, { error: 'Não autenticado.' });
  return sendJson(res, 200, { user: publicUser(user) });
}

function handleListUsers(req, res, users) {
  if (!requireAdmin(req, res, users)) return undefined;
  return sendJson(res, 200, { users: users.map(publicUser) });
}

export default async function handler(req, res) {
  try {
    if (!process.env.AUTH_SECRET || !process.env.INITIAL_PASSWORD) {
      return sendJson(res, 500, { error: 'Autenticação não configurada no servidor.' });
    }
    const action = new URL(req.url, 'http://localhost').searchParams.get('action');
    const users = await loadUsers();
    if (req.method === 'GET' && action === 'me') return handleMe(req, res, users);
    if (req.method === 'GET' && action === 'list-users') return handleListUsers(req, res, users);
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'Método não permitido.' });
    const body = await readBody(req);
    if (action === 'login') return await handleLogin(req, res, users, body);
    if (action === 'logout') {
      res.setHeader('Set-Cookie', sessionCookie(null));
      return sendJson(res, 200, { ok: true });
    }
    if (action === 'change-password') return await handleChangePassword(req, res, users, body);
    if (action === 'create-user') return await handleCreateUser(req, res, users, body);
    if (action === 'reset-password') return await handleResetPassword(req, res, users, body);
    if (action === 'toggle-active') return await handleToggleActive(req, res, users, body);
    if (action === 'delete-user') return await handleDeleteUser(req, res, users, body);
    return sendJson(res, 400, { error: 'Ação inválida.' });
  } catch (error) {
    console.error(JSON.stringify({ event: 'auth_error', message: error?.message }));
    return sendJson(res, 500, { error: 'Erro interno de autenticação.' });
  }
}
