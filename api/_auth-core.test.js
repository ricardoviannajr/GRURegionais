import { describe, expect, it } from 'vitest';
import {
  createUserRecord,
  hashPassword,
  isLocked,
  publicUser,
  registerFailedAttempt,
  signToken,
  validateNewPassword,
  validateUsername,
  verifyPassword,
  verifyToken,
} from './_auth-core.js';

describe('auth core', () => {
  it('hashes and verifies passwords without storing plain text', () => {
    const record = hashPassword('senha-secreta');
    expect(record.hash).not.toContain('senha-secreta');
    expect(verifyPassword('senha-secreta', record)).toBe(true);
    expect(verifyPassword('outra-senha', record)).toBe(false);
  });

  it('creates users that must change the initial password', () => {
    const user = createUserRecord('maria', 'inicial');
    expect(user.mustChangePassword).toBe(true);
    expect(user.role).toBe('user');
    expect(publicUser(user)).not.toHaveProperty('hash');
    expect(publicUser(user)).not.toHaveProperty('salt');
  });

  it('validates usernames', () => {
    expect(validateUsername(' Maria.Silva ')).toEqual({ username: 'maria.silva' });
    expect(validateUsername('ab').error).toBeTruthy();
    expect(validateUsername('com espaço').error).toBeTruthy();
  });

  it('validates new passwords', () => {
    expect(validateNewPassword('curta', 'inicial').error).toBeTruthy();
    expect(validateNewPassword('inicial123', 'inicial123').error).toBeTruthy();
    expect(validateNewPassword('nova-senha-1', 'inicial')).toEqual({});
  });

  it('signs, verifies and expires session tokens', () => {
    const user = createUserRecord('admin', 'inicial', 'admin');
    const token = signToken(user, 'segredo', 1000);
    expect(verifyToken(token, 'segredo', 1001)?.sub).toBe('admin');
    expect(verifyToken(token, 'outro', 1001)).toBeNull();
    expect(verifyToken(token, 'segredo', 1000 + 12 * 60 * 60 + 1)).toBeNull();
    expect(verifyToken('lixo', 'segredo', 1001)).toBeNull();
  });

  it('locks after repeated failed attempts', () => {
    const user = createUserRecord('joao', 'inicial');
    for (let attempt = 0; attempt < 5; attempt += 1) registerFailedAttempt(user, 1000);
    expect(isLocked(user, 1001)).toBe(true);
    expect(isLocked(user, 1000 + 16 * 60 * 1000)).toBe(false);
  });
});
