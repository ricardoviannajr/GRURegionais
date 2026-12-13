import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { AirportPanel } from './AirportPanel.jsx';
import { ErrorBoundary } from './ErrorBoundary.jsx';

const airport = {
  id: '1', aeroporto: 'Paulo Afonso', cidade: 'Paulo Afonso', uf: 'BA',
  regiao: 'Nordeste', icao: 'SBUF', iata: 'PAF', perfil: 'Turismo',
  apClass: 'AP-0', investimento_estimado_brl: 106200000,
  aisweb: {
    icao_aisweb: 'SBUF', ciad: 'BA0011', elevacao_m: 269, elevacao_ft: 884,
    pista: { designadores: '09/27', comprimento_m: 1800, largura_m: 45, tipo_piso: 'ASPH', pcn: '120/F/A/X/T' },
    operacao: { regras: 'VFR / IFR', periodo: 'Diurno / Noturno' },
    comunicacao: { designador: 'Rádio Paulo Afonso', frequencia_mhz: '125.850' },
  },
};

describe('AirportPanel weather transition', () => {
  it('renders while weather has not been fetched yet (data null, not loading)', () => {
    const html = renderToString(
      <AirportPanel airport={airport} weather={{ loading: false, data: null, error: '' }}
        collaborators={[]} flights={[]} />,
    );
    expect(html).toContain('Paulo Afonso');
    expect(html).toContain('Consultando condições locais');
    expect(html).toContain('Sem voo');
    expect(html).not.toContain('Operação: a confirmar');
  });

  it('keeps "a confirmar" when flights exist without day data', () => {
    const flights = [{ origin: ['Recife', 'SBRF'], destination: ['Paulo Afonso', 'SBUF'], number: 'XX 1', airline: 'Azul', departure: '09:00', arrival: '10:00', aircraft: 'ATR' }];
    const html = renderToString(
      <AirportPanel airport={airport} weather={{ loading: false, data: null, error: '' }}
        collaborators={[]} flights={flights} />,
    );
    expect(html).toContain('Operação: a confirmar');
  });

  it('shows operation days tag when flights carry day data', () => {
    const flights = [{ origin: ['Recife', 'SBRF'], destination: ['Paulo Afonso', 'SBUF'], days: [1, 4], number: 'XX 1', airline: 'Azul', departure: '09:00', arrival: '10:00', aircraft: 'ATR' }];
    const html = renderToString(
      <AirportPanel airport={airport} weather={{ loading: false, data: null, error: '' }}
        collaborators={[]} flights={flights} />,
    );
    expect(html).toContain('Seg · Qui');
  });
});

describe('ErrorBoundary', () => {
  it('shows a reload message instead of a blank screen after a render error', () => {
    const boundary = new ErrorBoundary({ children: null });
    boundary.state = ErrorBoundary.getDerivedStateFromError(new Error('boom'));
    const html = renderToString(boundary.render());
    expect(html).toContain('Algo saiu da rota');
    expect(html).toContain('Recarregar');
  });
});
