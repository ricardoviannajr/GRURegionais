import { neon } from '@neondatabase/serverless';

let client = null;
let schemaPromise = null;

export function getSql() {
  if (!process.env.DATABASE_URL) return null;
  if (!client) client = neon(process.env.DATABASE_URL);
  return client;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    username TEXT PRIMARY KEY,
    role TEXT NOT NULL DEFAULT 'user',
    salt TEXT NOT NULL,
    hash TEXT NOT NULL,
    must_change_password BOOLEAN NOT NULL DEFAULT true,
    active BOOLEAN NOT NULL DEFAULT true,
    token_version INTEGER NOT NULL DEFAULT 1,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_login_at TIMESTAMPTZ
  )`,
  `CREATE TABLE IF NOT EXISTS airports (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL DEFAULT 'regional',
    aeroporto TEXT NOT NULL,
    cidade TEXT NOT NULL,
    uf TEXT NOT NULL,
    regiao TEXT,
    icao TEXT,
    iata TEXT,
    investimento_estimado_brl BIGINT,
    concessionaria TEXT,
    perfil TEXT,
    ap_class TEXT,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    aisweb JSONB,
    sort_order INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS collaborators (
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    airport_iata TEXT NOT NULL,
    PRIMARY KEY (name, airport_iata)
  )`,
  `CREATE TABLE IF NOT EXISTS flights (
    origin_name TEXT NOT NULL,
    origin_icao TEXT NOT NULL,
    destination_name TEXT NOT NULL,
    destination_icao TEXT NOT NULL,
    airline TEXT NOT NULL,
    aircraft TEXT,
    number TEXT NOT NULL,
    departure TEXT NOT NULL,
    arrival TEXT NOT NULL,
    days TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (number, origin_icao, destination_icao, departure)
  )`,
  `ALTER TABLE flights ADD COLUMN IF NOT EXISTS days TEXT`,
  `CREATE TABLE IF NOT EXISTS notam_cache (
    icao TEXT PRIMARY KEY,
    payload JSONB NOT NULL,
    fetched_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE notam_cache ADD COLUMN IF NOT EXISTS source TEXT`,
  `CREATE TABLE IF NOT EXISTS panel_meta (
    key TEXT PRIMARY KEY,
    updated_at TIMESTAMPTZ NOT NULL
  )`,
  // Últimas cargas conhecidas (malha e cadastro atualizados em 13/12/2026);
  // a coleta de NOTAM atualiza a própria chave a cada execução.
  `INSERT INTO panel_meta (key, updated_at) VALUES
     ('flights', '2026-12-13T12:00:00-03:00'),
     ('data', '2026-12-13T12:00:00-03:00')
   ON CONFLICT (key) DO NOTHING`,
];

export async function ensureSchema(sql) {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      for (const statement of SCHEMA) await sql.query(statement);
    })().catch((error) => { schemaPromise = null; throw error; });
  }
  return schemaPromise;
}

export function rowToUser(row) {
  return {
    username: row.username,
    role: row.role,
    salt: row.salt,
    hash: row.hash,
    mustChangePassword: Boolean(row.must_change_password),
    active: row.active !== false,
    tokenVersion: row.token_version ?? 1,
    failedAttempts: row.failed_attempts ?? 0,
    lockedUntil: row.locked_until === null || row.locked_until === undefined
      ? null : Number(row.locked_until),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
    lastLoginAt: row.last_login_at ? new Date(row.last_login_at).toISOString() : null,
  };
}

export function rowToAirport(row) {
  const airport = {
    id: row.id,
    aeroporto: row.aeroporto,
    cidade: row.cidade,
    uf: row.uf,
    regiao: row.regiao,
    icao: row.icao,
    iata: row.iata,
    investimento_estimado_brl: row.investimento_estimado_brl === null
      ? undefined : Number(row.investimento_estimado_brl),
    concessionaria: row.concessionaria ?? undefined,
    perfil: row.perfil,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
  };
  if (row.ap_class) airport.apClass = row.ap_class;
  if (row.aisweb) {
    airport.aisweb = typeof row.aisweb === 'string' ? JSON.parse(row.aisweb) : row.aisweb;
  }
  return airport;
}

export function rowToFlight(row) {
  return {
    origin: [row.origin_name, row.origin_icao],
    destination: [row.destination_name, row.destination_icao],
    airline: row.airline,
    aircraft: row.aircraft,
    number: row.number,
    departure: row.departure,
    arrival: row.arrival,
    days: row.days ?? null,
  };
}
