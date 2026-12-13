import { get } from '@vercel/blob';
import { ensureSchema, getSql, rowToUser } from './_db.js';

async function importLegacyBlobUsers(sql) {
  try {
    const result = await get('auth/users.json', { access: 'private', useCache: false });
    if (!result || result.statusCode !== 200) return;
    const parsed = JSON.parse(await new Response(result.stream).text());
    // Migração única: preserva hash/salt/troca pendente do admin criado no Blob.
    for (const user of parsed.users ?? []) await upsertUser(sql, user);
  } catch (error) {
    if (error?.name !== 'BlobNotFoundError') throw error;
  }
}

async function upsertUser(sql, user) {
  await sql`
    INSERT INTO users (username, role, salt, hash, must_change_password, active,
      token_version, failed_attempts, locked_until, created_at, last_login_at)
    VALUES (${user.username}, ${user.role}, ${user.salt}, ${user.hash},
      ${Boolean(user.mustChangePassword)}, ${user.active !== false},
      ${user.tokenVersion ?? 1}, ${user.failedAttempts ?? 0}, ${user.lockedUntil ?? null},
      ${user.createdAt ?? new Date().toISOString()}, ${user.lastLoginAt ?? null})
    ON CONFLICT (username) DO UPDATE SET
      role = EXCLUDED.role, salt = EXCLUDED.salt, hash = EXCLUDED.hash,
      must_change_password = EXCLUDED.must_change_password, active = EXCLUDED.active,
      token_version = EXCLUDED.token_version, failed_attempts = EXCLUDED.failed_attempts,
      locked_until = EXCLUDED.locked_until, last_login_at = EXCLUDED.last_login_at`;
}

export async function loadUsers() {
  const sql = getSql();
  if (!sql) throw new Error('DATABASE_URL não configurada.');
  await ensureSchema(sql);
  let rows = await sql`SELECT * FROM users ORDER BY created_at, username`;
  if (rows.length === 0) {
    await importLegacyBlobUsers(sql);
    rows = await sql`SELECT * FROM users ORDER BY created_at, username`;
  }
  return rows.map(rowToUser);
}

export async function saveUsers(users) {
  const sql = getSql();
  if (!sql) throw new Error('DATABASE_URL não configurada.');
  await ensureSchema(sql);
  for (const user of users) await upsertUser(sql, user);
  const names = users.map((user) => user.username);
  if (names.length) {
    await sql`DELETE FROM users WHERE username <> ALL(${names})`;
  } else {
    await sql`DELETE FROM users`;
  }
}
