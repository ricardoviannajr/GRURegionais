import { getSql } from './_db.js';
import { loadPanelData, seedPanelData } from './_panel-seed.js';
import { currentUser, sendJson } from './_session.js';
import { loadUsers } from './_users.js';

async function loadSeedIfEmpty(sql) {
  const data = await loadPanelData(sql);
  if (data.airports.length > 0) return data;
  try {
    // Seed de migração fica fora do Git/bundle e sai do deploy após popular o Neon.
    const { seedData } = await import('./_seed-data.js');
    await seedPanelData(sql, seedData);
    return loadPanelData(sql);
  } catch (error) {
    if (error?.code === 'ERR_MODULE_NOT_FOUND') return data;
    throw error;
  }
}

export default async function handler(req, res) {
  try {
    if (req.method !== 'GET') return sendJson(res, 405, { error: 'Método não permitido.' });
    const sql = getSql();
    if (!sql || !process.env.AUTH_SECRET) {
      return sendJson(res, 500, { error: 'Banco de dados não configurado no servidor.' });
    }
    const user = currentUser(req, await loadUsers());
    if (!user) return sendJson(res, 401, { error: 'Não autenticado.' });
    if (user.mustChangePassword) {
      return sendJson(res, 403, { error: 'Troque a senha inicial para acessar o painel.' });
    }
    return sendJson(res, 200, await loadSeedIfEmpty(sql));
  } catch (error) {
    console.error(JSON.stringify({ event: 'data_error', message: error?.message }));
    return sendJson(res, 500, { error: 'Erro interno ao carregar os dados.' });
  }
}
