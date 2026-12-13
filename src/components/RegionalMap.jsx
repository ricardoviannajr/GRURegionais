import { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { LocateFixed, Map as MapIcon, MapPinned, Satellite } from 'lucide-react';
import { describeWeatherCode } from '../lib/weather.js';

const markerIcons = new Map();

function getAirportIcon(code, apClass, selected, detailed) {
  const markerClass = apClass ? `marker-${apClass.toLowerCase().replace('-', '')}` : 'marker-gru';
  const selectedClass = selected ? ' marker-selected' : '';
  const key = `${markerClass}:${selectedClass}:${detailed ? code : 'dot'}`;
  if (!markerIcons.has(key)) {
    markerIcons.set(key, detailed
      ? L.divIcon({
        className: 'airport-marker-wrap',
        html: `<span class="airport-marker ${markerClass}${selectedClass}">${code}</span>`,
        iconSize: [46, 26],
        iconAnchor: [23, 13],
      })
      : L.divIcon({
        className: 'airport-marker-wrap',
        html: `<span class="airport-dot ${markerClass}${selectedClass}"></span>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      }));
  }
  return markerIcons.get(key);
}

function ZoomTracker({ onZoom }) {
  const map = useMapEvents({
    zoomend: () => onZoom(map.getZoom()),
    load: () => onZoom(map.getZoom()),
  });
  useEffect(() => { onZoom(map.getZoom()); }, [map, onZoom]);
  return null;
}

function MapFocus({ airport, bounds }) {
  const map = useMap();
  useEffect(() => {
    const focusSelected = () => {
      if (airport) map.flyTo([airport.latitude, airport.longitude], 6, { duration: 0.7 });
      else map.fitBounds(bounds, { padding: [50, 50] });
    };
    document.addEventListener('map-focus-selected', focusSelected);
    return () => document.removeEventListener('map-focus-selected', focusSelected);
  }, [airport, bounds, map]);
  useEffect(() => {
    const focusAirport = (event) => {
      const { latitude, longitude, zoom } = event.detail ?? {};
      if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
        map.flyTo([latitude, longitude], Number.isFinite(zoom) ? zoom : 13, { duration: 0.7 });
      }
    };
    document.addEventListener('map-focus-airport', focusAirport);
    return () => document.removeEventListener('map-focus-airport', focusAirport);
  }, [map]);
  return null;
}

function MapLegend() {
  return (
    <div className="map-legend">
      <span><i className="legend-dot" /> Regionais</span>
      <span><i className="legend-dot legend-gru" /> GRU Airport</span>
    </div>
  );
}

function PopupContent({ airport, weather, isRegional, satellite, onToggleSatellite }) {
  return (
    <div className="popup-content">
      <span className="popup-code">{airport.aisweb?.icao_aisweb ?? airport.icao} <b>·</b> {airport.iata}</span>
      <strong>{airport.cidade}</strong>
      <span>{airport.aeroporto}</span>
      {isRegional && <small>Pista {airport.aisweb.pista.designadores} · {airport.aisweb.pista.comprimento_m.toLocaleString('pt-BR')} m</small>}
      {weather.data && <small className="popup-weather">{Math.round(weather.data.temperature_2m)}° · {describeWeatherCode(weather.data.weather_code)}</small>}
      {weather.loading && <small>Consultando clima...</small>}
      {weather.error && <small>Clima indisponível</small>}
      <button
        className="popup-layer-button"
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onToggleSatellite(airport);
        }}
      >
        {satellite ? <MapIcon size={14} /> : <Satellite size={14} />}
        {satellite ? 'Voltar ao mapa de ruas' : 'Ver imagem de satélite'}
      </button>
    </div>
  );
}

export function RegionalMap({ airports, selectedId, weather, onSelect }) {
  const [satellite, setSatellite] = useState(false);
  const [zoom, setZoom] = useState(4);
  const selected = airports.find((airport) => airport.id === selectedId);
  const airportBounds = useMemo(
    () => L.latLngBounds(airports.map((airport) => [airport.latitude, airport.longitude])),
    [airports],
  );

  function selectAirport(airport) {
    onSelect(airport.aisweb ? airport.id : 'gru');
    document.dispatchEvent(new CustomEvent('map-focus-airport', {
      detail: { latitude: airport.latitude, longitude: airport.longitude, zoom: 6 },
    }));
  }

  function toggleSatellite(airport) {
    setSatellite((current) => !current);
    onSelect(airport.aisweb ? airport.id : 'gru');
    document.dispatchEvent(new CustomEvent('map-focus-airport', {
      detail: { latitude: airport.latitude, longitude: airport.longitude },
    }));
  }

  return (
    <section className="map-panel" aria-label="Mapa dos aeroportos">
      <div className="map-heading">
        <div><MapPinned size={17} /><span>COBERTURA NACIONAL</span></div>
        <button type="button" title="Centralizar aeroporto selecionado" aria-label="Centralizar aeroporto selecionado" onClick={() => document.dispatchEvent(new CustomEvent('map-focus-selected'))}><LocateFixed size={16} /></button>
      </div>
      <nav className="airport-selector" aria-label="Selecionar aeroporto">
        {airports.map((airport) => {
          const code = airport.aisweb?.icao_aisweb ?? airport.icao;
          const active = airport.id === selectedId;
          return (
            <button
              key={airport.id}
              type="button"
              className={active ? 'airport-chip airport-chip-active' : 'airport-chip'}
              aria-pressed={active}
              onClick={() => selectAirport(airport)}
            >
              <strong>{code}</strong>
              <span>{airport.cidade}</span>
            </button>
          );
        })}
      </nav>
      <MapContainer bounds={airportBounds} boundsOptions={{ padding: [24, 24] }} scrollWheelZoom className="regional-map">
        {satellite ? (
          <TileLayer
            key="satellite"
            attribution="Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          />
        ) : (
          <TileLayer
            key="streets"
            attribution="Tiles &copy; Esri, HERE, Garmin, FAO, NOAA, USGS, OpenStreetMap contributors, and the GIS User Community"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"
          />
        )}
        <MapFocus airport={selected} bounds={airportBounds} />
        <ZoomTracker onZoom={setZoom} />
        {airports.map((airport) => {
          const isRegional = Boolean(airport.aisweb);
          const icao = airport.aisweb?.icao_aisweb ?? airport.icao;
          return (
            <Marker
              key={airport.id}
              position={[airport.latitude, airport.longitude]}
              icon={getAirportIcon(icao, isRegional ? airport.apClass : null, airport.id === selectedId, airport.id === selectedId || zoom >= 6)}
              title={`${icao} · ${airport.apClass ?? ''} · ${airport.aeroporto} (${airport.iata})`}
              zIndexOffset={airport.id === selectedId ? 1000 : 0}
              bubblingMouseEvents={false}
              eventHandlers={{
                click: (event) => {
                  onSelect(isRegional ? airport.id : 'gru');
                },
              }}
            >
              <Popup><PopupContent airport={airport} weather={weather} isRegional={isRegional} satellite={satellite} onToggleSatellite={toggleSatellite} /></Popup>
            </Marker>
          );
        })}
      </MapContainer>
      {selected && <div className="map-caption"><span><i /> {selected.cidade}, {selected.uf}</span><span>{selected.aisweb?.icao_aisweb ?? selected.icao} · {selected.iata}</span></div>}
      <MapLegend />
    </section>
  );
}