import { ArrowRight } from 'lucide-react';
import { flightDaysLabel } from '../lib/flight-route.js';
import { flightsForAirport } from '../lib/panel-data.js';

export function FlightSchedule({ airportIcao, flights }) {
  const airportFlights = flightsForAirport(flights, airportIcao);

  return (
    <section className="flight-section">
      <div className="section-title"><span>VOOS PROGRAMADOS</span><small>MALHA REGULAR</small></div>
      {airportFlights.length === 0 && (
        <p className="flight-note">Sem voo regular confirmado para este aeroporto.</p>
      )}
      <ul className="flight-list">
        {airportFlights.map((flight, index) => (
          <li className="flight-row" key={`${flight.number}-${flight.departure}-${index}`}>
            <div className="flight-route">
              <span>{flight.origin[0]} <small>{flight.origin[1]}</small></span>
              <ArrowRight size={13} />
              <span>{flight.destination[0]} <small>{flight.destination[1]}</small></span>
            </div>
            <div className="flight-info">
              <span><strong>{flight.number}</strong> · {flight.airline}</span>
              <time>{flight.departure}–{flight.arrival}</time>
            </div>
            <small className="flight-aircraft">
              {flightDaysLabel(flight) ?? 'Dias a confirmar'}
              {flight.aircraft ? ` · ${flight.aircraft}` : ''}
            </small>
          </li>
        ))}
      </ul>
    </section>
  );
}
