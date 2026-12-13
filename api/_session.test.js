import { afterEach, describe, expect, it } from 'vitest';
import { createUserRecord, signToken } from './_auth-core.js';
import { currentUser, readCookie, sessionCookie } from './_session.js';

const admin = createUserRecord('admin', 'inicial', 'admin');

function reqWithCookie(token) {
  return { headers: { cookie: `outro=1; gru_session=${encodeURIComponent(token)}` } };
}

describe('session helpers', () => {
  afterEach(() => { delete process.env.AUTH_SECRET; });

  it('reads the session cookie among others', () => {
    expect(readCookie(reqWithCookie('abc.def'))).toBe('abc.def');
    expect(readCookie({ headers: {} })).toBeNull();
  });

  it('builds an httpOnly cookie and clears it on logout', () => {
    expect(sessionCookie('tok')).toContain('HttpOnly');
    expect(sessionCookie(null)).toContain('Max-Age=0');
  });

  it('accepts a valid token and rejects version mismatch or inactive user', () => {
    process.env.AUTH_SECRET = 'segredo-teste';
    const token = signToken(admin, 'segredo-teste');
    expect(currentUser(reqWithCookie(token), [admin])?.username).toBe('admin');
    expect(currentUser(reqWithCookie(token), [{ ...admin, tokenVersion: 99 }])).toBeNull();
    expect(currentUser(reqWithCookie(token), [{ ...admin, active: false }])).toBeNull();
    expect(currentUser({ headers: {} }, [admin])).toBeNull();
  });
});
