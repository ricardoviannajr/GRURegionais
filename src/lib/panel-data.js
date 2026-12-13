export async function fetchPanelData(timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch('/api/data', {
      credentials: 'same-origin', signal: controller.signal,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error ?? 'Erro ao carregar os dados do painel.');
    if (!Array.isArray(data.airports) || data.airports.length === 0) {
      throw new Error('O painel retornou sem aeroportos. Tente de novo em instantes.');
    }
    return data;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('O carregamento demorou demais. Verifique a conexão e tente de novo.');
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export function collaboratorsForAirport(collaborators, airportIata) {
  return collaborators.filter((collaborator) => collaborator.airportIata === airportIata);
}

export function flightsForAirport(flights, icao) {
  return flights.filter(({ origin, destination }) => origin[1] === icao || destination[1] === icao);
}

export function sortAirportsByIcao(airports) {
  const code = (airport) => airport.aisweb?.icao_aisweb ?? airport.icao ?? '';
  return [...airports].sort((a, b) => code(a).localeCompare(code(b)));
}
