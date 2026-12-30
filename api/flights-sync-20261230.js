import { ensureSchema, getSql } from './_db.js';
import { sendJson } from './_session.js';

const SPLIT_ROUTES = [
  {
    number: 'AD 2650',
    originIcao: 'SBCY',
    destinationIcao: 'SSKW',
    variants: [
      { days: 'Ter,Qui', departure: '12:10', arrival: '13:40' },
      { days: 'Sáb', departure: '12:20', arrival: '13:50' },
    ],
  },
  {
    number: 'AD 2651',
    originIcao: 'SSKW',
    destinationIcao: 'SBCY',
    variants: [
      { days: 'Ter,Qui', departure: '14:25', arrival: '15:45' },
      { days: 'Sáb', departure: '14:35', arrival: '15:55' },
    ],
  },
  {
    number: 'AD 2638',
    originIcao: 'SBCY',
    destinationIcao: 'SBVH',
    variants: [
      { days: 'Ter,Qui', departure: '12:10', arrival: '13:20' },
      { days: 'Sáb', departure: '12:15', arrival: '13:25' },
    ],
  },
  {
    number: 'AD 2639',
    originIcao: 'SBVH',
    destinationIcao: 'SBCY',
    variants: [
      { days: 'Ter,Qui', departure: '14:05', arrival: '15:10' },
      { days: 'Sáb', departure: '14:10', arrival: '15:15' },
    ],
  },
];

async function syncAraguaina(sql) {
  await sql`
    UPDATE flights
    SET departure = '02:50'
    WHERE number LIKE '%2167'
      AND origin_icao = 'SWGN'
      AND destination_icao = 'SBPJ'
      AND departure = '02:45'`;
}

async function syncSplitRoute(sql, spec) {
  const [template] = await sql`
    SELECT origin_name, destination_name, airline, aircraft, sort_order
    FROM flights
    WHERE number = ${spec.number}
      AND origin_icao = ${spec.originIcao}
      AND destination_icao = ${spec.destinationIcao}
    ORDER BY sort_order, departure
    LIMIT 1`;
  if (!template) return;

  for (const variant of spec.variants) {
    await sql`
      INSERT INTO flights (
        origin_name, origin_icao, destination_name, destination_icao,
        airline, aircraft, number, departure, arrival, days, sort_order
      ) VALUES (
        ${template.origin_name}, ${spec.originIcao},
        ${template.destination_name}, ${spec.destinationIcao},
        ${template.airline}, ${template.aircraft}, ${spec.number},
        ${variant.departure}, ${variant.arrival}, ${variant.days},
        ${template.sort_order}
      )
      ON CONFLICT (number, origin_icao, destination_icao, departure) DO UPDATE
        SET arrival = EXCLUDED.arrival, days = EXCLUDED.days`;
  }

  const keepDepartures = spec.variants.map((v) => v.departure);
  await sql`
    DELETE FROM flights
    WHERE number = ${spec.number}
      AND origin_icao = ${spec.originIcao}
      AND destination_icao = ${spec.destinationIcao}
      AND NOT (departure = ANY(${keepDepartures}))`;
}

export default async function handler(req, res) {
  try {
    const syncToken = process.env.FLIGHTS_SYNC_TOKEN;
    if (!syncToken || req.headers['x-sync-token'] !== syncToken) {
      return sendJson(res, 401, { error: 'Não autorizado.' });
    }
    if (!['GET', 'POST'].includes(req.method)) {
      return sendJson(res, 405, { error: 'Método não permitido.' });
    }
    const sql = getSql();
    if (!sql) return sendJson(res, 500, { error: 'Banco de dados não configurado no servidor.' });
    await ensureSchema(sql);

    if (req.method === 'GET') {
      const flights = await sql`SELECT * FROM flights ORDER BY sort_order, number, departure`;
      const meta = await sql`SELECT * FROM panel_meta ORDER BY key`;
      return sendJson(res, 200, { flights, meta });
    }

    const [{ total: before }] = await sql`SELECT count(*)::int AS total FROM flights`;
    await syncAraguaina(sql);
    for (const spec of SPLIT_ROUTES) {
      await syncSplitRoute(sql, spec);
    }
    await sql`
      INSERT INTO panel_meta (key, updated_at) VALUES ('flights', now())
      ON CONFLICT (key) DO UPDATE SET updated_at = now()`;

    const [{ total: after }] = await sql`SELECT count(*)::int AS total FROM flights`;
    const flights = await sql`
      SELECT * FROM flights
      WHERE (number LIKE '%2167' AND origin_icao = 'SWGN' AND destination_icao = 'SBPJ')
         OR number IN ('AD 2650', 'AD 2651', 'AD 2638', 'AD 2639')
      ORDER BY sort_order, number, departure`;

    return sendJson(res, 200, { before, after, flights });
  } catch (error) {
    console.error(JSON.stringify({ event: 'flights_sync_error', message: error?.message }));
    return sendJson(res, 500, { error: 'Erro interno na sincronização da malha.' });
  }
}
