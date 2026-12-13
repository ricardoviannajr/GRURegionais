import { useEffect, useState } from 'react';
import { RadioTower } from 'lucide-react';
import { AdminUsers } from './components/AdminUsers.jsx';
import { AirportPanel } from './components/AirportPanel.jsx';
import { AuthGate } from './components/AuthGate.jsx';
import { RegionalMap } from './components/RegionalMap.jsx';
import { allAirports, airports } from './data/airports.js';
import { fetchWeather } from './lib/weather.js';
import brandLogo from '../docs/docs_gru/gruregionais.png';

function Panel({ user, onLogout }) {
  const [showUsers, setShowUsers] = useState(false);
  const [selectedId, setSelectedId] = useState(airports[0].id);
  const [weather, setWeather] = useState({ loading: true, data: null, error: '' });
  const selectedAirport = allAirports.find((airport) => airport.id === selectedId) ?? null;

  useEffect(() => {
    if (!selectedAirport) {
      setWeather({ loading: false, data: null, error: '' });
      return undefined;
    }

    const controller = new AbortController();
    setWeather({ loading: true, data: null, error: '' });
    fetchWeather(selectedAirport, controller.signal)
      .then((data) => setWeather({ loading: false, data, error: '' }))
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setWeather({ loading: false, data: null, error: 'Clima indisponível. Verifique a conexão.' });
        }
      });
    return () => controller.abort();
  }, [selectedAirport]);

  function selectAirport(airport) {
    setSelectedId(airport.id);
    document.dispatchEvent(new CustomEvent('map-focus-airport', {
      detail: { latitude: airport.latitude, longitude: airport.longitude, zoom: 6 },
    }));
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <img className="brand-logo" src={brandLogo} alt="GRU Regionais" />
        </div>
        <div className="network-status"><RadioTower size={15} /> <span>12 AEROPORTOS</span><i /></div>
        <div className="session-actions">
          <span>{user.username}</span>
          {user.role === 'admin' ? (
            <button type="button" onClick={() => setShowUsers(true)}>Usuários</button>
          ) : null}
          <button type="button" onClick={onLogout}>Sair</button>
        </div>
      </header>

      <nav className="airport-selector" aria-label="Selecionar aeroporto">
        {[...airports]
          .sort((a, b) => a.aisweb.icao_aisweb.localeCompare(b.aisweb.icao_aisweb))
          .map((airport) => {
          const active = airport.id === selectedId;
          return (
            <button
              key={airport.id}
              type="button"
              className={active ? 'airport-chip airport-chip-active' : 'airport-chip'}
              aria-pressed={active}
              onClick={() => selectAirport(airport)}
            >
              <strong>{airport.aisweb.icao_aisweb}</strong>
              <span>{airport.cidade}</span>
            </button>
          );
        })}
      </nav>

      <section className="workspace">
        {selectedAirport?.aisweb ? (
          <AirportPanel
            airport={selectedAirport}
            weather={weather}
          />
        ) : (
          <aside className="airport-panel airport-panel-empty" aria-label="Ficha do aeroporto">
            <span>Selecione um aeroporto regional no mapa.</span>
          </aside>
        )}
        <RegionalMap
          airports={allAirports}
          selectedId={selectedId}
          weather={weather}
          onSelect={setSelectedId}
        />
      </section>
      {showUsers ? <AdminUsers onClose={() => setShowUsers(false)} /> : null}
      <footer className="app-footer">
        <span>GESTÃO DE AEROPORTOS REGIONAIS</span>
      </footer>
    </main>
  );
}
export function App() {
  return (
    <AuthGate>
      {(user, onLogout) => <Panel user={user} onLogout={onLogout} />}
    </AuthGate>
  );
}
