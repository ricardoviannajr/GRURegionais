import { useEffect, useMemo, useState } from 'react';
import { Marker, Polyline, Tooltip } from 'react-leaflet';
import L from 'leaflet';
import { arcPoints, pointAtArc, routesForAirport } from '../lib/flight-route.js';

const LEG_MS = 5200;
const PAUSE_MS = 700;

function planeIcon(bearing) {
  return L.divIcon({
    className: 'plane-marker-wrap',
    html: `<span class="plane-marker" style="transform: rotate(${bearing}deg)">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d="M12 2 L14.5 9 L21 13 L21 15 L14.5 13.5 L14 19 L16 21 L16 22.5 L12 21.5 L8 22.5 L8 21 L10 19 L9.5 13.5 L3 15 L3 13 L9.5 9 Z"
          fill="#e8590c" stroke="#fff" stroke-width="1.1" stroke-linejoin="round"/>
      </svg></span>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  );
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event) => setReduced(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

function progressAt(elapsed, offsetMs) {
  const cycle = (LEG_MS + PAUSE_MS) * 2;
  const time = (elapsed + offsetMs) % cycle;
  if (time < LEG_MS) return time / LEG_MS;
  if (time < LEG_MS + PAUSE_MS) return 1;
  if (time < LEG_MS * 2 + PAUSE_MS) return 1 - (time - LEG_MS - PAUSE_MS) / LEG_MS;
  return 0;
}

export function FlightRouteAnimation({ airports, selected, flights }) {
  const reducedMotion = useReducedMotion();
  const [elapsed, setElapsed] = useState(0);
  const routes = useMemo(
    () => routesForAirport(selected, airports, flights)
      .map((route) => ({ ...route, points: arcPoints(route.from, route.to) })),
    [airports, flights, selected],
  );

  useEffect(() => {
    if (reducedMotion || routes.length === 0) return undefined;
    let frame;
    const start = performance.now();
    const tick = (now) => {
      setElapsed(now - start);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reducedMotion, routes]);

  return routes.map((route, index) => {
    const t = reducedMotion ? 0.5 : progressAt(elapsed, index * 1600);
    const { position, bearing } = pointAtArc(route.points, t);
    const returning = !reducedMotion && progressAt(elapsed + 60, index * 1600) < t;
    return (
      <span key={`${route.from.icao}-${route.to.icao}`}>
        <Polyline
          positions={route.points}
          pathOptions={{ color: '#e8590c', weight: 2, opacity: 0.75, dashArray: '5 7' }}
        >
          <Tooltip sticky>{route.from.cidade} ({route.from.icao}) ↔ {route.to.cidade} ({route.to.icao})</Tooltip>
        </Polyline>
        {!reducedMotion && (
          <Marker
            position={position}
            icon={planeIcon(returning ? bearing + 180 : bearing)}
            interactive={false}
            zIndexOffset={900}
          />
        )}
        <Marker
          position={[route.from.latitude, route.from.longitude]}
          icon={L.divIcon({
            className: 'airport-marker-wrap',
            html: `<span class="route-endpoint">${route.from.icao}</span>`,
            iconSize: [46, 20],
            iconAnchor: [23, 10],
          })}
          interactive={false}
          zIndexOffset={800}
        />
      </span>
    );
  });
}
