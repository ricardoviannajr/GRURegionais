import { describe, expect, it } from 'vitest';
import { rowToAirport, rowToFlight, rowToUser } from './_db.js';

describe('database row mapping', () => {
  it('maps a user row preserving hash, lockout and pending password change', () => {
    const user = rowToUser({
      username: 'admin', role: 'admin', salt: 's', hash: 'h',
      must_change_password: true, active: true, token_version: 3,
      failed_attempts: 2, locked_until: '123456', created_at: '2026-12-13T00:00:00Z',
      last_login_at: null,
    });
    expect(user).toMatchObject({
      username: 'admin', salt: 's', hash: 'h', mustChangePassword: true,
      tokenVersion: 3, failedAttempts: 2, lockedUntil: 123456, lastLoginAt: null,
    });
  });

  it('maps regional and reference airport rows', () => {
    const regional = rowToAirport({
      id: 'x', aeroporto: 'A', cidade: 'C', uf: 'SP', regiao: 'Sudeste', icao: 'SBXX',
      iata: 'XXX', investimento_estimado_brl: '1000000', concessionaria: null, perfil: 'P',
      ap_class: 'AP-1', latitude: '-1.5', longitude: '-2.5', aisweb: { icao_aisweb: 'SBXX' },
    });
    expect(regional.apClass).toBe('AP-1');
    expect(regional.investimento_estimado_brl).toBe(1000000);
    expect(regional.latitude).toBe(-1.5);
    const reference = rowToAirport({
      id: 'gru', aeroporto: 'G', cidade: 'Guarulhos', uf: 'SP', latitude: -23, longitude: -46,
      investimento_estimado_brl: null, aisweb: null, ap_class: null,
    });
    expect(reference.aisweb).toBeUndefined();
    expect(reference.investimento_estimado_brl).toBeUndefined();
  });

  it('maps a flight row to origin/destination pairs', () => {
    expect(rowToFlight({
      origin_name: 'Alfa', origin_icao: 'SBAA', destination_name: 'Beta',
      destination_icao: 'SBBB', airline: 'Azul', aircraft: 'ATR', number: 'AD 1',
      departure: '08:00', arrival: '09:00', days: 'seg,qua,sex',
    })).toEqual({
      origin: ['Alfa', 'SBAA'], destination: ['Beta', 'SBBB'], airline: 'Azul',
      aircraft: 'ATR', number: 'AD 1', departure: '08:00', arrival: '09:00',
      days: 'seg,qua,sex',
    });
  });
});
