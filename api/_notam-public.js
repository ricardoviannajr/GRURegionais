// Coleta da consulta pública de NOTAM do AISWEB (formulário "localidade"),
// usada enquanto a chave da API oficial do DECEA não chega. Uma requisição
// por ICAO, sequencial, 3x/dia: a consulta com vários códigos separados
// por vírgula responde 302 (bloqueio), a individual responde 200.
export const NOTAM_PUBLIC_URL = 'https://aisweb.decea.mil.br/?i=notam';
export const NOTAM_PUBLIC_SOURCE = 'AISWEB (consulta pública)';
export const NOTAM_API_SOURCE = 'AISWEB/DECEA (API)';

const stripTags = (html) => html
  .replace(/<br\s*\/?>/gi, '\n')
  .replace(/<\/?p[^>]*>/gi, '\n')
  .replace(/<[^>]+>/g, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

function parsePeriod(text) {
  const match = text.match(/(\d{2})\/(\d{2})\/(\d{2}) (\d{2}):(\d{2}) a (PERM|(\d{2})\/(\d{2})\/(\d{2}) (\d{2}):(\d{2}))/);
  if (!match) return { start: null, end: null };
  const [, d1, m1, y1, h1, min1, endText, d2, m2, y2, h2, min2] = match;
  const start = new Date(Date.UTC(2000 + Number(y1), Number(m1) - 1, Number(d1), Number(h1), Number(min1)));
  const end = endText === 'PERM' ? 'PERM'
    : new Date(Date.UTC(2000 + Number(y2), Number(m2) - 1, Number(d2), Number(h2), Number(min2)));
  return { start: start.toISOString(), end: end === 'PERM' ? 'PERM' : end.toISOString() };
}

export function notamSingleUrl(notamId) {
  return /^\d+$/.test(String(notamId ?? ''))
    ? `https://aisweb.decea.mil.br/?i=notam&view=single&notam_id=${notamId}`
    : null;
}

function parseBlock(block) {
  const id = block.match(/badge[^"]*">([A-Z]\d{4}\/\d{2})</)?.[1] ?? null;
  const url = notamSingleUrl(block.match(/notam_id=(\d+)/)?.[1]);
  const msg = stripTags(block.match(/<div class="msg"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '');
  const lines = msg.split('\n').map((line) => line.trim()).filter(Boolean)
    .filter((line) => !line.startsWith('Q)') && !line.startsWith('ORIGEM:'));
  const period = parsePeriod(stripTags(block.match(/title="Período">([^<]+)</)?.[1] ?? ''));
  const schedule = stripTags(block.match(/fa-clock"><\/i>\s*([^<]+)/)?.[1] ?? '').trim() || null;
  return { id, url, start: period.start, end: period.end, schedule, text: lines.join(' ') || null };
}

export function parsePublicNotamsHtml(html, now = new Date()) {
  if (!html || !/NOTAM<\/strong> \(\d+\)/.test(html)) {
    throw new Error('Resposta inesperada da consulta pública do AISWEB.');
  }
  const blocks = html.match(/<div class="notam">[\s\S]*?<\/p>\s*<\/div>/g) ?? [];
  const seen = new Set();
  return blocks.map(parseBlock)
    .filter((notam) => (notam.text || notam.id) && !seen.has(notam.id) && seen.add(notam.id))
    .filter((notam) => notam.end === 'PERM' || !notam.end || new Date(notam.end) > now)
    .sort((a, b) => String(b.start || '').localeCompare(String(a.start || '')));
}

export async function fetchPublicNotams(icao, fetchImpl = fetch, now = new Date()) {
  const response = await fetchImpl(NOTAM_PUBLIC_URL, {
    method: 'POST',
    signal: AbortSignal.timeout(30000),
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      referer: NOTAM_PUBLIC_URL,
      'user-agent': 'Mozilla/5.0 (compatible; GRURegionaisPainel/1.0)',
    },
    body: new URLSearchParams({ icaocode: icao, tipo: 'N', busca: 'localidade' }),
  });
  if (!response.ok) throw new Error(`AISWEB respondeu HTTP ${response.status} para ${icao}.`);
  return parsePublicNotamsHtml(await response.text(), now);
}
