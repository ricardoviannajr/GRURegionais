// Aeroportos de conexão fora da lista de regionais (coordenadas públicas).
export const EXTERNAL_AIRPORTS = {
  SBCF: { cidade: 'Confins', latitude: -19.635, longitude: -43.966 },
  SBCY: { cidade: 'Cuiabá', latitude: -15.653, longitude: -56.116 },
  SBFZ: { cidade: 'Fortaleza', latitude: -3.776, longitude: -38.533 },
  SBRF: { cidade: 'Recife', latitude: -8.127, longitude: -34.923 },
  SBSV: { cidade: 'Salvador', latitude: -12.909, longitude: -38.323 },
  SBKP: { cidade: 'Viracopos', latitude: -23.007, longitude: -47.134 },
  SBBR: { cidade: 'Brasília', latitude: -15.869, longitude: -47.920 },
  SBPJ: { cidade: 'Palmas', latitude: -10.291, longitude: -48.357 },
};

const DAY_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const DAY_ALIASES = {
  dom: 0, domingo: 0, seg: 1, segunda: 1, ter: 2, terca: 2, qua: 3, quarta: 3,
  qui: 4, quinta: 4, sex: 5, sexta: 5, sab: 6, sabado: 6,
};

export function airportIcao(airport) {
  return airport?.aisweb?.icao_aisweb ?? airport?.icao ?? null;
}

function resolveEndpoint(icao, name, airports) {
  const known = airports.find((airport) => airportIcao(airport) === icao);
  if (known) return { icao, cidade: known.cidade, latitude: known.latitude, longitude: known.longitude };
  const external = EXTERNAL_AIRPORTS[icao];
  return external ? { icao, ...external } : null;
}

export function routesForAirport(selected, airports, flights) {
  if (!selected?.aisweb) return [];
  const icao = airportIcao(selected);
  const endpoints = new Map();
  for (const flight of flights ?? []) {
    const [origin, destination] = [flight.origin, flight.destination];
    const other = origin?.[1] === icao ? destination : destination?.[1] === icao ? origin : null;
    if (other && !endpoints.has(other[1])) {
      const resolved = resolveEndpoint(other[1], other[0], airports);
      if (resolved) endpoints.set(other[1], resolved);
    }
  }
  // Sem voos cadastrados, nenhuma rota é desenhada: GRU é só referência no mapa.
  return [...endpoints.values()].map((endpoint) => ({
    from: endpoint,
    to: { icao, cidade: selected.cidade, latitude: selected.latitude, longitude: selected.longitude },
  }));
}

export function routeBounds(routes) {
  if (!routes?.length) return null;
  const points = routes.flatMap((route) => [route.from, route.to])
    .map((point) => [point.latitude, point.longitude]);
  return points;
}

export function arcPoints(from, to, segments = 48) {
  const midLat = (from.latitude + to.latitude) / 2;
  const lngScale = Math.max(Math.cos((midLat * Math.PI) / 180), 0.2);
  const dx = (to.longitude - from.longitude) * lngScale;
  const dy = to.latitude - from.latitude;
  const distance = Math.hypot(dx, dy) || 0.001;
  const lift = Math.min(distance * 0.22, 6);
  const control = {
    latitude: midLat + (-dx / distance) * lift,
    longitude: (from.longitude + to.longitude) / 2 + (dy / distance) * lift / lngScale,
  };
  return Array.from({ length: segments + 1 }, (_, index) => {
    const t = index / segments;
    const a = (1 - t) ** 2;
    const b = 2 * (1 - t) * t;
    const c = t ** 2;
    return [
      a * from.latitude + b * control.latitude + c * to.latitude,
      a * from.longitude + b * control.longitude + c * to.longitude,
    ];
  });
}

export function pointAtArc(points, t) {
  const clamped = Math.min(Math.max(t, 0), 1);
  const position = clamped * (points.length - 1);
  const index = Math.min(Math.floor(position), points.length - 2);
  const fraction = position - index;
  const [lat1, lng1] = points[index];
  const [lat2, lng2] = points[index + 1];
  const latitude = lat1 + (lat2 - lat1) * fraction;
  const longitude = lng1 + (lng2 - lng1) * fraction;
  const lngScale = Math.cos((latitude * Math.PI) / 180);
  const bearing = (Math.atan2((lng2 - lng1) * lngScale, lat2 - lat1) * 180) / Math.PI;
  return { position: [latitude, longitude], bearing };
}

function parseDays(value) {
  const items = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/[,;/\s]+/) : [];
  return items.map((item) => {
    if (typeof item === 'number') return item >= 0 && item <= 6 ? item : null;
    const key = String(item).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return key in DAY_ALIASES ? DAY_ALIASES[key] : null;
  }).filter((day) => day !== null);
}

export function flightDaysLabel(flight) {
  const days = new Set(parseDays(flight?.days ?? flight?.dias ?? flight?.weekdays));
  if (days.size === 0) return null;
  if (days.size === 7) return 'Diário';
  const order = [1, 2, 3, 4, 5, 6, 0];
  return order.filter((day) => days.has(day)).map((day) => DAY_LABELS[day]).join(' · ');
}

export function operationDaysLabel(flights, icao) {
  const days = new Set();
  let hasFlight = false;
  for (const flight of flights ?? []) {
    if (flight.origin?.[1] === icao || flight.destination?.[1] === icao) {
      hasFlight = true;
      parseDays(flight.days ?? flight.dias ?? flight.weekdays).forEach((day) => days.add(day));
    }
  }
  // Sem nenhum voo cadastrado, a etiqueta diz direto: "Sem voo".
  if (!hasFlight) return 'Sem voo';
  if (days.size === 0) return null;
  if (days.size === 7) return 'Diário';
  const order = [1, 2, 3, 4, 5, 6, 0];
  return order.filter((day) => days.has(day)).map((day) => DAY_LABELS[day]).join(' · ');
}
