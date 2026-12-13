import { verifyToken } from './_auth-core.js';

export const COOKIE_NAME = 'gru_session';

export function sendJson(res, status, body) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export function sessionCookie(token) {
  const maxAge = token ? 12 * 60 * 60 : 0;
  return `${COOKIE_NAME}=${token ?? ''}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

export function readCookie(req) {
  const header = req.headers?.cookie ?? '';
  const part = header.split(';').map((item) => item.trim())
    .find((item) => item.startsWith(`${COOKIE_NAME}=`));
  return part ? decodeURIComponent(part.slice(COOKIE_NAME.length + 1)) : null;
}

export function currentUser(req, users) {
  const payload = verifyToken(readCookie(req), process.env.AUTH_SECRET);
  if (!payload) return null;
  const user = users.find((item) => item.username === payload.sub) ?? null;
  if (!user || user.active === false) return null;
  if ((user.tokenVersion ?? 1) !== payload.tv) return null;
  return user;
}
