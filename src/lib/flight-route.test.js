import { describe, expect, it } from 'vitest';
import { arcPoints, operationDaysLabel, pointAtArc, routeBounds, routesForAirport } from './flight-route.js';

const gru = { id: 'gru', icao: 'SBGR', cidade: 'Guarulhos', latitude: -23.44, longitude: -46.47 };
const aracati = {
  id: 8, icao: 'SBAC', cidade: 'Aracati', latitude: -4.57, longitude: -37.8,
  aisweb: { icao_aisweb: 'SBAC' },
};
const flights = [
  { origin: ['Confins', 'SBCF'], destination: ['Aracati', 'SBAC'] },
  { origin: ['Aracati', 'SBAC'], destination: ['Fortaleza', 'SBFZ'] },
  { origin: ['Fortaleza', 'SBFZ'], destination: ['Aracati', 'SBAC'] },
];

describe('routesForAirport', () => {
  it('usa as rotas reais do aeroporto, sem duplicar destinos', () => {
    const routes = routesForAirport(aracati, [aracati, gru], flights);
    expect(routes.map((route) => route.from.icao)).toEqual(['SBCF', 'SBFZ']);
    expect(routes[0].to.icao).toBe('SBAC');
  });

  it('sem voos cadastrados, não desenha rota (sem fallback para GRU)', () => {
    expect(routesForAirport(aracati, [aracati, gru], [])).toEqual([]);
  });

  it('Lençóis mostra as duas rotas reais: Confins e Salvador', () => {
    const lencois = {
      id: 2, icao: 'SBLE', cidade: 'Lençóis', latitude: -12.478, longitude: -41.277,
      aisweb: { icao_aisweb: 'SBLE' },
    };
    const lencoisFlights = [
      { origin: ['Confins', 'SBCF'], destination: ['Lençóis', 'SBLE'] },
      { origin: ['Lençóis', 'SBLE'], destination: ['Salvador', 'SBSV'] },
      { origin: ['Salvador', 'SBSV'], destination: ['Lençóis', 'SBLE'] },
      { origin: ['Lençóis', 'SBLE'], destination: ['Confins', 'SBCF'] },
    ];
    const routes = routesForAirport(lencois, [lencois, gru], lencoisFlights);
    expect(routes.map((route) => route.from.icao)).toEqual(['SBCF', 'SBSV']);
    const points = routeBounds(routes);
    expect(points).toContainEqual([-12.909, -38.323]); // Salvador dentro do enquadramento
    expect(points).toContainEqual([-19.635, -43.966]); // Confins também
  });

  it('não anima rota para o próprio GRU', () => {
    expect(routesForAirport(gru, [aracati, gru], flights)).toEqual([]);
  });
});

describe('arcPoints', () => {
  it('começa e termina nos aeroportos e curva no meio', () => {
    const points = arcPoints({ latitude: -23.44, longitude: -46.47 }, aracati);
    expect(points[0]).toEqual([-23.44, -46.47]);
    expect(points.at(-1)[0]).toBeCloseTo(-4.57);
    const straightMid = [(-23.44 + -4.57) / 2, (-46.47 + -37.8) / 2];
    const arcMid = points[Math.floor(points.length / 2)];
    expect(Math.hypot(arcMid[0] - straightMid[0], arcMid[1] - straightMid[1])).toBeGreaterThan(0.5);
  });

  it('pointAtArc interpola posição e rumo', () => {
    const points = arcPoints({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 10 });
    const start = pointAtArc(points, 0);
    const end = pointAtArc(points, 1);
    expect(start.position).toEqual([0, 0]);
    expect(end.position[1]).toBeCloseTo(10);
    expect(Number.isFinite(start.bearing)).toBe(true);
  });
});

describe('operationDaysLabel', () => {
  it('resume os dias dos voos do aeroporto', () => {
    const withDays = [
      { origin: ['Confins', 'SBCF'], destination: ['Aracati', 'SBAC'], days: [1, 3, 5] },
      { origin: ['Aracati', 'SBAC'], destination: ['Fortaleza', 'SBFZ'], days: ['sex', 'sáb'] },
      { origin: ['Recife', 'SBRF'], destination: ['Garanhuns', 'SNGN'], days: [2] },
    ];
    expect(operationDaysLabel(withDays, 'SBAC')).toBe('Seg · Qua · Sex · Sáb');
  });

  it('retorna Diário com os 7 dias e null sem dado', () => {
    const daily = [{ origin: ['A', 'SBAA'], destination: ['B', 'SBBB'], days: [0, 1, 2, 3, 4, 5, 6] }];
    expect(operationDaysLabel(daily, 'SBAA')).toBe('Diário');
    expect(operationDaysLabel(flights, 'SBAC')).toBeNull();
    expect(operationDaysLabel([], 'SBAC')).toBe('Sem voo');
  });
});
