// Seed idempotente do Neon: DATABASE_URL=... node scripts/seed-neon.mjs
// Lê api/_seed-data.js (local, fora do Git) e faz upsert de aeroportos,
// colaboradores e voos. Usuários são migrados do Blob pela própria api/auth.js.
import { neon } from '@neondatabase/serverless';
import { seedPanelData, loadPanelData } from '../api/_panel-seed.js';
import { seedData } from '../api/_seed-data.js';

if (!process.env.DATABASE_URL) {
  console.error(JSON.stringify({ event: 'seed_error', message: 'DATABASE_URL ausente' }));
  process.exit(1);
}
const sql = neon(process.env.DATABASE_URL);
await seedPanelData(sql, seedData);
const data = await loadPanelData(sql);
console.log(JSON.stringify({
  event: 'seed_done',
  airports: data.airports.length,
  collaborators: data.collaborators.length,
  flights: data.flights.length,
}));
