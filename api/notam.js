import { ensureSchema, getSql } from './_db.js';
import { fetchNotams, isCacheFresh, NOTAM_SOURCE_URL } from './_notam.js';
import { NOTAM_API_SOURCE, NOTAM_PUBLIC_SOURCE } from './_notam-public.js';
import { currentUser, sendJson } from './_session.js';
import { loadUsers } from './_users.js';

async function readCache(sql, icao) {
  const rows = await sql`SELECT payload, fetched_at, source FROM notam_cache WHERE icao = ${icao}`;
  if (!rows.length) return null;
  const payload = typeof rows[0].payload === 'string' ? JSON.parse(rows[0].payload) : rows[0].payload;
  return {
    notams: payload,
    fetchedAt: new Date(rows[0].fetched_at).toISOString(),
    source: rows[0].source ?? NOTAM_PUBLIC_SOURCE,
  };
}

async function writeCache(sql, icao, notams, source) {
  await sql`
    INSERT INTO notam_cache (icao, payload, fetched_at, source)
    VALUES (${icao}, ${JSON.stringify(notams)}, now(), ${source})
    ON CONFLICT (icao) DO UPDATE
      SET payload = EXCLUDED.payload, fetched_at = now(), source = EXCLUDED.source`;
}

export default async function handler(req, res) {
  try {
    if (req.method !== 'GET') return sendJson(res, 405, { error: 'Método não permitido.' });
    const icao = String(req.query?.icao || '').toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(icao)) return sendJson(res, 400, { error: 'Código ICAO inválido.' });
    const sql = getSql();
    if (!sql || !process.env.AUTH_SECRET) {
      return sendJson(res, 500, { error: 'Banco de dados não configurado no servidor.' });
    }
    const user = currentUser(req, await loadUsers());
    if (!user) return sendJson(res, 401, { error: 'Não autenticado.' });
    if (user.mustChangePassword) return sendJson(res, 403, { error: 'Troque a senha inicial para acessar o painel.' });

    await ensureSchema(sql);
    const cache = await readCache(sql, icao);
    const base = { icao, sourceUrl: NOTAM_SOURCE_URL };
    const hasKey = Boolean(process.env.AISWEB_API_KEY && process.env.AISWEB_API_PASS);

    // Sem chave: serve a última coleta programada da consulta pública
    // (6h/12h/18h). Com chave: a API oficial tem prioridade e renova o cache.
    if (!hasKey) {
      if (!cache) {
        return sendJson(res, 200, {
          ...base, configured: false, source: NOTAM_PUBLIC_SOURCE,
          notams: [], consultedAt: new Date().toISOString(),
        });
      }
      return sendJson(res, 200, {
        ...base, configured: true, cached: true, source: cache.source,
        consultedAt: cache.fetchedAt, notams: cache.notams,
      });
    }
    if (cache?.source === NOTAM_API_SOURCE && isCacheFresh(cache.fetchedAt)) {
      return sendJson(res, 200, {
        ...base, configured: true, cached: true, source: cache.source,
        consultedAt: cache.fetchedAt, notams: cache.notams,
      });
    }
    try {
      const notams = await fetchNotams(icao);
      await writeCache(sql, icao, notams, NOTAM_API_SOURCE);
      return sendJson(res, 200, {
        ...base, configured: true, cached: false, source: NOTAM_API_SOURCE,
        consultedAt: new Date().toISOString(), notams,
      });
    } catch (error) {
      console.error(JSON.stringify({ event: 'notam_error', icao, message: error?.message }));
      if (cache) {
        return sendJson(res, 200, {
          ...base, configured: true, cached: true, stale: true, source: cache.source,
          consultedAt: cache.fetchedAt, notams: cache.notams,
        });
      }
      return sendJson(res, 502, { error: 'Não foi possível consultar os NOTAMs no AISWEB agora.' });
    }
  } catch (error) {
    console.error(JSON.stringify({ event: 'notam_handler_error', message: error?.message }));
    return sendJson(res, 500, { error: 'Erro interno ao consultar NOTAMs.' });
  }
}
