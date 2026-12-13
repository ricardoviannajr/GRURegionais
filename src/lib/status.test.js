import { describe, expect, it } from 'vitest';
import { formatUpdatedAt, statusModules } from './status.js';

const NOW = new Date('2026-12-13T23:30:00Z'); // 20h30 em Brasília

describe('formatUpdatedAt', () => {
  it('shows only the time for today (Brasília)', () => {
    expect(formatUpdatedAt('2026-12-13T21:02:00Z', NOW)).toBe('18h02');
  });
  it('shows day and time for older updates', () => {
    expect(formatUpdatedAt('2026-12-12T15:00:00Z', NOW)).toBe('12/12 às 12h00');
  });
  it('returns null without a reliable timestamp', () => {
    expect(formatUpdatedAt(null, NOW)).toBeNull();
    expect(formatUpdatedAt('lixo', NOW)).toBeNull();
  });
});

describe('statusModules', () => {
  it('lists modules with timestamps and omits unknown ones', () => {
    const modules = statusModules(
      { notam: '2026-12-13T21:02:00Z', flights: '2026-12-13T15:00:00Z' },
      '2026-12-13T23:29:00Z',
      NOW,
    );
    expect(modules.map((m) => m.label)).toEqual([
      'NOTAMs (AISWEB)', 'Voos / malha', 'Clima (Open-Meteo)',
    ]);
    expect(modules[0].value).toBe('18h02');
  });
});
