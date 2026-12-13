import { useEffect, useState } from 'react';
import { MapPinned } from 'lucide-react';
import { AdminUsers } from './components/AdminUsers.jsx';
import { AviationLoading } from './components/AviationLoading.jsx';
import { AirportPanel } from './components/AirportPanel.jsx';
import { AuthGate } from './components/AuthGate.jsx';
import { RegionalMap } from './components/RegionalMap.jsx';
import { StatusIndicator } from './components/StatusIndicator.jsx';
import { fetchPanelData, sortAirportsByIcao } from './lib/panel-data.js';
import { fetchWeather } from './lib/weather.js';
import brandLogo from '../docs/docs_gru/gruregionais.png';

function Panel({ user, onLogout }) {
  const [showUsers, setShowUsers] = useState(false);
  const [panelData, setPanelData] = useState(null);
  const [dataError, setDataError] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const airports = panelData?.airports ?? [];
  const allAirports = panelData?.gruAirport ? [...airports, panelData.gruAirport] : airports;
  const [weather, setWeather] = useState({ loading: true, data: null, error: '' });
  const [weatherAt, setWeatherAt] = useState(null);
  const selectedAirport = allAirports.find((airport) => airport.id === selectedId) ?? null;

  useEffect(() => {
    let cancelled = false;
    setDataError('');
    fetchPanelData()
      .then((data) => {
        if (cancelled) return;
        setPanelData(data);
        setSelectedId(data.airports[0]?.id ?? null);
      })
      .catch((error) => { if (!cancelled) setDataError(error.message); });
    return () => { cancelled = true; };
  }, [loadAttempt]);

  useEffect(() => {
    if (!selectedAirport) {
      setWeather({ loading: false, data: null, error: '' });
      return undefined;
    }

    const controller = new AbortController();
    setWeather({ loading: true, data: null, error: '' });
    fetchWeather(selectedAirport, controller.signal)
      .then((data) => { setWeather({ loading: false, data, error: '' }); setWeatherAt(new Date().toISOString()); })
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

  if (!panelData) {
    return (
      <AviationLoading
        error={dataError}
        onRetry={() => setLoadAttempt((attempt) => attempt + 1)}
        onLogout={onLogout}
      />
    );
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <img className="brand-logo" src={brandLogo} alt="GRU Regionais" />
        </div>
        <StatusIndicator meta={panelData.meta} weatherAt={weatherAt} />
        <div className="session-actions">
          <span>{user.username}</span>
          {user.role === 'admin' ? (
            <button type="button" onClick={() => setShowUsers(true)}>Usuários</button>
          ) : null}
          <button type="button" onClick={onLogout}>Sair</button>
        </div>
      </header>

      <nav className="airport-selector" aria-label="Selecionar aeroporto">
        {sortAirportsByIcao(airports).map((airport) => {
          const active = airport.id === selectedId;
          return (
            <button
              key={airport.id}
              type="button"
              className={active ? 'airport-chip airport-chip-active' : 'airport-chip'}
              aria-pressed={active}
              onClick={() => selectAirport(airport)}
            >
              <strong>{airport.aisweb?.icao_aisweb ?? airport.icao}</strong>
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
            collaborators={panelData?.collaborators ?? []}
            flights={panelData?.flights ?? []}
          />
        ) : (
          <aside className="airport-panel airport-panel-empty" aria-label="Ficha do aeroporto">
            <span>{dataError || (panelData ? 'Selecione um aeroporto regional no mapa.' : 'Carregando dados do painel…')}</span>
          </aside>
        )}
        {allAirports.length > 0 ? (
          <RegionalMap
            airports={allAirports}
            selectedId={selectedId}
            weather={weather}
            flights={panelData?.flights ?? []}
            onSelect={setSelectedId}
          />
        ) : (
          <section className="map-panel" aria-label="Mapa dos aeroportos">
            <div className="map-heading">
              <div><MapPinned size={17} /><span>COBERTURA NACIONAL</span></div>
            </div>
            <p className="map-loading">{dataError || 'Carregando mapa…'}</p>
          </section>
        )}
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
