export const NOTAM_SOURCE_URL = 'https://aisweb.decea.mil.br/?i=notam';
export const NOTAM_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const decodeXml = (text) => text
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&amp;/g, '&').trim();

function tagValue(block, names) {
  for (const name of names) {
    const match = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i'));
    if (match) return decodeXml(match[1].replace(/<[^>]+>/g, ' '));
  }
  return null;
}

export function parseNotamDate(value) {
  if (!value) return null;
  const text = String(value).trim().toUpperCase();
  if (text === 'PERM') return 'PERM';
  const compact = text.match(/^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/);
  if (compact) {
    const [, yy, mm, dd, hh, min] = compact;
    return new Date(Date.UTC(2000 + Number(yy), Number(mm) - 1, Number(dd), Number(hh), Number(min)));
  }
  const parsed = new Date(text.replace(' ', 'T') + (text.includes('T') ? '' : 'Z'));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function parseRawNotam(text) {
  const field = (letter) => {
    const match = text.match(new RegExp(`\\b${letter}\\)\\s*([\\s\\S]*?)(?=\\s+[A-G]\\)|$)`, 'i'));
    return match ? match[1].trim() : null;
  };
  const head = text.match(/\b([A-Z]\d{4}\/\d{2})\b/);
  return {
    id: head ? head[1] : null,
    start: parseNotamDate(field('B')),
    end: parseNotamDate(field('C')),
    schedule: field('D'),
    text: field('E'),
  };
}

function normalize(block) {
  const raw = tagValue(block, ['e', 'texto', 'text', 'notam', 'mensagem']);
  const fromRaw = raw && /\b[ABC]\)/.test(raw) ? parseRawNotam(raw) : {};
  const start = parseNotamDate(tagValue(block, ['b', 'inicio', 'dt_inicio', 'start', 'validFrom'])) ?? fromRaw.start ?? null;
  const end = parseNotamDate(tagValue(block, ['c', 'fim', 'dt_fim', 'end', 'validTo'])) ?? fromRaw.end ?? null;
  const text = (fromRaw.text || raw || '').replace(/\s+/g, ' ').trim();
  const numericId = [tagValue(block, ['notam_id']), tagValue(block, ['id'])]
    .find((value) => /^\d+$/.test(String(value ?? '').trim()));
  return {
    id: fromRaw.id || tagValue(block, ['numero', 'nof', 'id']) || null,
    url: numericId
      ? `https://aisweb.decea.mil.br/?i=notam&view=single&notam_id=${String(numericId).trim()}`
      : null,
    start: start instanceof Date ? start.toISOString() : start,
    end: end instanceof Date ? end.toISOString() : end,
    schedule: tagValue(block, ['d', 'horario', 'schedule']) || fromRaw.schedule || null,
    text: text || null,
  };
}

export function parseNotamsXml(xml, now = new Date()) {
  if (!xml || /erro|error|invalid/i.test(xml.slice(0, 200)) && !/<item|<notam/i.test(xml)) {
    throw new Error('Resposta inesperada da API AISWEB.');
  }
  const blocks = xml.match(/<item[^>]*>[\s\S]*?<\/item>/gi)
    || xml.match(/<notam[^>]*>[\s\S]*?<\/notam>/gi) || [];
  return blocks.map(normalize)
    .filter((notam) => notam.text || notam.id)
    .filter((notam) => notam.end === 'PERM' || !notam.end || new Date(notam.end) > now)
    .sort((a, b) => String(b.start || '').localeCompare(String(a.start || '')));
}

export function isCacheFresh(fetchedAt, now = new Date()) {
  return Boolean(fetchedAt) && now - new Date(fetchedAt) < NOTAM_CACHE_TTL_MS;
}

export async function fetchNotams(icao, env = process.env, fetchImpl = fetch) {
  const params = new URLSearchParams({
    apiKey: env.AISWEB_API_KEY, apiPass: env.AISWEB_API_PASS,
    area: 'notam', icaoCode: icao,
  });
  const response = await fetchImpl(`https://aisweb.decea.mil.br/api/?${params}`, {
    signal: AbortSignal.timeout(15000),
    headers: { accept: 'application/xml, text/xml, */*' },
  });
  if (!response.ok) throw new Error(`AISWEB respondeu HTTP ${response.status}.`);
  return parseNotamsXml(await response.text());
}
