export async function fetchPanelData() {
  const response = await fetch('/api/data', { credentials: 'same-origin' });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? 'Erro ao carregar os dados do painel.');
  return data;
}

export function collaboratorsForAirport(collaborators, airportIata) {
  return collaborators.filter((collaborator) => collaborator.airportIata === airportIata);
}

export function flightsForAirport(flights, icao) {
  return flights.filter(({ origin, destination }) => origin[1] === icao || destination[1] === icao);
}

export function sortAirportsByIcao(airports) {
  return [...airports].sort((a, b) => a.aisweb.icao_aisweb.localeCompare(b.aisweb.icao_aisweb));
}
