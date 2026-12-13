import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  collaboratorsForAirport, fetchPanelData, flightsForAirport, sortAirportsByIcao,
} from './panel-data.js';

const collaborators = [
  { name: 'Ana', role: 'Supervisor', airportIata: 'AAA' },
  { name: 'Beto', role: 'AVSEC', airportIata: 'BBB' },
  { name: 'Cida', role: 'AVSEC', airportIata: 'AAA' },
];

const flights = [
  { origin: ['Alfa', 'SBAA'], destination: ['Beta', 'SBBB'], number: 'XX 1' },
  { origin: ['Beta', 'SBBB'], destination: ['Gama', 'SBCC'], number: 'XX 2' },
];

describe('panel data helpers', () => {
  it('filters collaborators by airport IATA', () => {
    expect(collaboratorsForAirport(collaborators, 'AAA').map(({ name }) => name))
      .toEqual(['Ana', 'Cida']);
    expect(collaboratorsForAirport(collaborators, 'ZZZ')).toEqual([]);
  });

  it('filters flights connected to an airport ICAO', () => {
    expect(flightsForAirport(flights, 'SBBB')).toHaveLength(2);
    expect(flightsForAirport(flights, 'SBAA')).toHaveLength(1);
    expect(flightsForAirport(flights, 'SBZZ')).toEqual([]);
  });

  it('sorts regional airports by AISWEB ICAO without mutating the input', () => {
    const airports = [
      { id: 'b', aisweb: { icao_aisweb: 'SBBB' } },
      { id: 'a', aisweb: { icao_aisweb: 'SBAA' } },
    ];
    expect(sortAirportsByIcao(airports).map(({ id }) => id)).toEqual(['a', 'b']);
    expect(airports[0].id).toBe('b');
  });

  it('sorts airports without AISWEB data by ICAO instead of crashing', () => {
    const airports = [
      { id: 'b', icao: 'SBBB' },
      { id: 'a', icao: 'SBAA', aisweb: null },
    ];
    expect(sortAirportsByIcao(airports).map(({ id }) => id)).toEqual(['a', 'b']);
    expect(sortAirportsByIcao([])).toEqual([]);
  });
});

describe('fetchPanelData', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('rejects an empty airport list instead of loading forever', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true, json: async () => ({ airports: [] }),
    })));
    await expect(fetchPanelData()).rejects.toThrow('sem aeroportos');
  });

  it('times out with a clear message', async () => {
    vi.stubGlobal('fetch', vi.fn((url, options) => new Promise((resolve, reject) => {
      options.signal.addEventListener('abort', () => {
        const error = new Error('aborted');
        error.name = 'AbortError';
        reject(error);
      });
    })));
    await expect(fetchPanelData(10)).rejects.toThrow('demorou demais');
  });
});
