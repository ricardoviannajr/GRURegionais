import { describe, expect, it } from 'vitest';
import { isCacheFresh, parseNotamDate, parseNotamsXml } from './_notam.js';

const NOW = new Date('2026-12-13T22:00:00Z');

describe('parseNotamDate', () => {
  it('parses compact NOTAM dates as UTC and PERM', () => {
    expect(parseNotamDate('2612131200').toISOString()).toBe('2026-12-13T12:00:00.000Z');
    expect(parseNotamDate('PERM')).toBe('PERM');
    expect(parseNotamDate('')).toBeNull();
  });
});

describe('parseNotamsXml', () => {
  it('extracts vigente NOTAMs and drops expired ones', () => {
    const xml = `<aisweb><item><id>A1234/26</id><b>2612010000</b><c>2701312359</c>
      <e>RWY 09/27 CLSD DUE WIP</e></item>
      <item><id>A0001/26</id><b>2601010000</b><c>2601312359</c><e>EXPIRED</e></item></aisweb>`;
    const notams = parseNotamsXml(xml, NOW);
    expect(notams).toHaveLength(1);
    expect(notams[0].id).toBe('A1234/26');
    expect(notams[0].text).toContain('RWY 09/27 CLSD');
    expect(notams[0].end).toBe('2027-01-31T23:59:00.000Z');
  });

  it('parses raw NOTAM fields Q/A/B/C/D/E', () => {
    const xml = `<aisweb><item><e>A1235/26 NOTAMN Q) SBBS/QMRLC/IV/NBO/A/000/999
      A) SBUF B) 2612131000 C) PERM D) H24 E) TWY A CLSD</e></item></aisweb>`;
    const [notam] = parseNotamsXml(xml, NOW);
    expect(notam.id).toBe('A1235/26');
    expect(notam.end).toBe('PERM');
    expect(notam.schedule).toBe('H24');
    expect(notam.text).toBe('TWY A CLSD');
  });

  it('returns empty list when there are no items', () => {
    expect(parseNotamsXml('<aisweb></aisweb>', NOW)).toEqual([]);
  });
});

describe('isCacheFresh', () => {
  it('accepts cache younger than 24h only', () => {
    expect(isCacheFresh('2026-12-13T10:00:00Z', NOW)).toBe(true);
    expect(isCacheFresh('2026-12-12T10:00:00Z', NOW)).toBe(false);
    expect(isCacheFresh(null, NOW)).toBe(false);
  });
});
