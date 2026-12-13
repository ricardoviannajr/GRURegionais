import { ensureSchema, rowToAirport, rowToFlight } from './_db.js';

async function upsertAirport(sql, airport, kind, sortOrder) {
  await sql`
    INSERT INTO airports (id, kind, aeroporto, cidade, uf, regiao, icao, iata,
      investimento_estimado_brl, concessionaria, perfil, ap_class, latitude, longitude,
      aisweb, sort_order)
    VALUES (${airport.id}, ${kind}, ${airport.aeroporto}, ${airport.cidade}, ${airport.uf},
      ${airport.regiao ?? null}, ${airport.icao ?? null}, ${airport.iata ?? null},
      ${airport.investimento_estimado_brl ?? null}, ${airport.concessionaria ?? null},
      ${airport.perfil ?? null}, ${airport.apClass ?? null}, ${airport.latitude},
      ${airport.longitude}, ${airport.aisweb ? JSON.stringify(airport.aisweb) : null},
      ${sortOrder})
    ON CONFLICT (id) DO UPDATE SET
      kind = EXCLUDED.kind, aeroporto = EXCLUDED.aeroporto, cidade = EXCLUDED.cidade,
      uf = EXCLUDED.uf, regiao = EXCLUDED.regiao, icao = EXCLUDED.icao,
      iata = EXCLUDED.iata, investimento_estimado_brl = EXCLUDED.investimento_estimado_brl,
      concessionaria = EXCLUDED.concessionaria, perfil = EXCLUDED.perfil,
      ap_class = EXCLUDED.ap_class, latitude = EXCLUDED.latitude,
      longitude = EXCLUDED.longitude, aisweb = EXCLUDED.aisweb,
      sort_order = EXCLUDED.sort_order`;
}

export async function seedPanelData(sql, seed) {
  await ensureSchema(sql);
  for (const [index, airport] of seed.airports.entries()) {
    await upsertAirport(sql, airport, 'regional', index);
  }
  await upsertAirport(sql, seed.gruAirport, 'reference', seed.airports.length);
  for (const collaborator of seed.collaborators) {
    await sql`
      INSERT INTO collaborators (name, role, airport_iata)
      VALUES (${collaborator.name}, ${collaborator.role}, ${collaborator.airportIata})
      ON CONFLICT (name, airport_iata) DO UPDATE SET role = EXCLUDED.role`;
  }
  for (const [index, flight] of seed.flights.entries()) {
    await sql`
      INSERT INTO flights (origin_name, origin_icao, destination_name, destination_icao,
        airline, aircraft, number, departure, arrival, days, sort_order)
      VALUES (${flight.origin[0]}, ${flight.origin[1]}, ${flight.destination[0]},
        ${flight.destination[1]}, ${flight.airline}, ${flight.aircraft ?? null},
        ${flight.number}, ${flight.departure}, ${flight.arrival},
        ${flight.days ?? null}, ${index})
      ON CONFLICT (number, origin_icao, destination_icao, departure) DO UPDATE SET
        origin_name = EXCLUDED.origin_name, destination_name = EXCLUDED.destination_name,
        airline = EXCLUDED.airline, aircraft = EXCLUDED.aircraft,
        arrival = EXCLUDED.arrival, days = EXCLUDED.days,
        sort_order = EXCLUDED.sort_order`;
  }
}

export async function loadPanelData(sql) {
  await ensureSchema(sql);
  const [airportRows, collaboratorRows, flightRows, metaRows, notamRows] = await Promise.all([
    sql`SELECT * FROM airports ORDER BY sort_order, id`,
    sql`SELECT name, role, airport_iata FROM collaborators ORDER BY airport_iata, name`,
    sql`SELECT * FROM flights ORDER BY sort_order`,
    sql`SELECT key, updated_at FROM panel_meta`,
    sql`SELECT max(fetched_at) AS last_at FROM notam_cache`,
  ]);
  const meta = Object.fromEntries(
    metaRows.map((row) => [row.key, new Date(row.updated_at).toISOString()]),
  );
  if (notamRows[0]?.last_at) meta.notam = new Date(notamRows[0].last_at).toISOString();
  return {
    meta,
    airports: airportRows.filter((row) => row.kind === 'regional').map(rowToAirport),
    gruAirport: airportRows.filter((row) => row.kind === 'reference').map(rowToAirport)[0] ?? null,
    collaborators: collaboratorRows.map((row) => ({
      name: row.name, role: row.role, airportIata: row.airport_iata,
    })),
    flights: flightRows.map(rowToFlight),
  };
}
