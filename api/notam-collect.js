import { ensureSchema, getSql } from './_db.js';
import { fetchNotams } from './_notam.js';
import { fetchPublicNotams, NOTAM_API_SOURCE, NOTAM_PUBLIC_SOURCE } from './_notam-public.js';
import { sendJson } from './_session.js';

// Coleta programada (6h/12h/18h America/Sao_Paulo) dos NOTAMs dos 13
// aeródromos. Sem chave da API DECEA usa a consulta pública do AISWEB;
// com chave, a API oficial tem prioridade. O endpoint é acionado pela
// rotina agendada e se autolimita: no máximo uma coleta a cada 2h.
const MIN_INTERVAL_MS = 2 * 60 * 60 * 1000;
const DELAY_MS = 800;

const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

async function writeCache(sql, icao, notams, source) {
  await sql`
    INSERT INTO notam_cache (icao, payload, fetched_at, source)
    VALUES (${icao}, ${JSON.stringify(notams)}, now(), ${source})
    ON CONFLICT (icao) DO UPDATE
      SET payload = EXCLUDED.payload, fetched_at = now(), source = EXCLUDED.source`;
}

export default async function handler(req, res) {
  try {
    if (!['GET', 'POST'].includes(req.method)) {
      return sendJson(res, 405, { error: 'Método não permitido.' });
    }
    const sql = getSql();
    if (!sql) return sendJson(res, 500, { error: 'Banco de dados não configurado no servidor.' });
    await ensureSchema(sql);

    // ICAO do AISWEB quando difere do cadastro (ex.: Barreirinhas SSRS),
    // que é o código que a ficha do painel usa para consultar NOTAM.
    const rows = await sql`
      SELECT coalesce(aisweb->>'icao_aisweb', icao) AS icao
      FROM airports WHERE icao IS NOT NULL ORDER BY sort_order`;
    const icaos = [...new Set(rows.map((row) => row.icao))];

    const [last] = await sql`
      SELECT max(fetched_at) AS last_at, count(*)::int AS total,
        bool_or(payload::text LIKE '%"id"%' AND payload::text NOT LIKE '%"url"%') AS sem_url
      FROM notam_cache
      WHERE icao = ANY(${icaos})`;
    // Migração 13/12/2026: cache gravado antes do link direto por NOTAM
    // (campo url) pode recoletar uma vez, sem esperar o intervalo mínimo.
    const migracaoUrl = last?.sem_url
      && new Date(last.last_at) < new Date('2026-12-14T03:00:00Z');
    if (!migracaoUrl && last?.last_at && last.total >= icaos.length
      && Date.now() - new Date(last.last_at) < MIN_INTERVAL_MS) {
      return sendJson(res, 200, {
        collected: false, reason: 'coleta recente', lastAt: new Date(last.last_at).toISOString(),
      });
    }
    const useApi = Boolean(process.env.AISWEB_API_KEY && process.env.AISWEB_API_PASS);
    const source = useApi ? NOTAM_API_SOURCE : NOTAM_PUBLIC_SOURCE;
    const counts = {};
    const errors = {};
    for (const icao of icaos) {
      try {
        const notams = useApi ? await fetchNotams(icao) : await fetchPublicNotams(icao);
        await writeCache(sql, icao, notams, source);
        counts[icao] = notams.length;
      } catch (error) {
        errors[icao] = error?.message ?? 'erro';
        console.error(JSON.stringify({ event: 'notam_collect_error', icao, message: errors[icao] }));
      }
      await sleep(DELAY_MS);
    }
    const collectedAt = new Date().toISOString();
    if (Object.keys(counts).length > 0) {
      await sql`
        INSERT INTO panel_meta (key, updated_at) VALUES ('notam', now())
        ON CONFLICT (key) DO UPDATE SET updated_at = now()`;
    }
    return sendJson(res, 200, { collected: true, source, collectedAt, counts, errors });
  } catch (error) {
    console.error(JSON.stringify({ event: 'notam_collect_handler_error', message: error?.message }));
    return sendJson(res, 500, { error: 'Erro interno na coleta de NOTAMs.' });
  }
}
