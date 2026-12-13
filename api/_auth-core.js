import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const SESSION_TTL_SECONDS = 12 * 60 * 60;
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCKOUT_MS = 15 * 60 * 1000;

export function normalizeUsername(value) {
  return String(value ?? '').trim().toLowerCase();
}

export function validateUsername(value) {
  const username = normalizeUsername(value);
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
    return { error: 'Usuário deve ter de 3 a 32 caracteres: letras, números, ponto, hífen ou underline.' };
  }
  return { username };
}

export function validateNewPassword(password, initialPassword) {
  if (typeof password !== 'string' || password.length < 8) {
    return { error: 'A nova senha deve ter pelo menos 8 caracteres.' };
  }
  if (password === initialPassword) {
    return { error: 'A nova senha não pode ser a senha inicial.' };
  }
  return {};
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password, record) {
  if (typeof password !== 'string' || !record?.salt || !record?.hash) return false;
  const candidate = scryptSync(password, record.salt, 64);
  const expected = Buffer.from(record.hash, 'hex');
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

export function createUserRecord(username, password, role = 'user') {
  const { salt, hash } = hashPassword(password);
  return {
    username,
    role,
    salt,
    hash,
    mustChangePassword: true,
    active: true,
    tokenVersion: 1,
    failedAttempts: 0,
    lockedUntil: null,
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
  };
}

export function publicUser(user) {
  return {
    username: user.username,
    role: user.role,
    mustChangePassword: Boolean(user.mustChangePassword),
    active: user.active !== false,
    createdAt: user.createdAt ?? null,
    lastLoginAt: user.lastLoginAt ?? null,
  };
}

function base64UrlEncode(value) {
  return Buffer.from(value).toString('base64url');
}

function sign(payloadPart, secret) {
  return createHmac('sha256', secret).update(payloadPart).digest('base64url');
}

export function signToken(user, secret, nowSeconds = Math.floor(Date.now() / 1000)) {
  const payload = {
    sub: user.username,
    role: user.role,
    tv: user.tokenVersion ?? 1,
    iat: nowSeconds,
    exp: nowSeconds + SESSION_TTL_SECONDS,
  };
  const payloadPart = base64UrlEncode(JSON.stringify(payload));
  return `${payloadPart}.${sign(payloadPart, secret)}`;
}

export function verifyToken(token, secret, nowSeconds = Math.floor(Date.now() / 1000)) {
  if (typeof token !== 'string' || !secret) return null;
  const [payloadPart, signature] = token.split('.');
  if (!payloadPart || !signature) return null;
  const expected = Buffer.from(sign(payloadPart, secret));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  try {
    const payload = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'));
    if (!payload.sub || !payload.exp || payload.exp <= nowSeconds) return null;
    return payload;
  } catch {
    return null;
  }
}

export function isLocked(user, now = Date.now()) {
  return Boolean(user?.lockedUntil && user.lockedUntil > now);
}

export function registerFailedAttempt(user, now = Date.now()) {
  user.failedAttempts = (user.failedAttempts ?? 0) + 1;
  if (user.failedAttempts >= MAX_FAILED_ATTEMPTS) {
    user.lockedUntil = now + LOCKOUT_MS;
    user.failedAttempts = 0;
  }
  return user;
}
