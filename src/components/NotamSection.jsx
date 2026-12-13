import { useEffect, useState } from 'react';
import { ArrowUpRight, TriangleAlert } from 'lucide-react';

export function formatNotamDate(value) {
  if (!value) return 'não informado';
  if (value === 'PERM') return 'permanente';
  return new Date(value).toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'UTC',
  }) + ' UTC';
}

function NotamItem({ notam }) {
  return (
    <article className="notam-item">
      <div className="notam-head">
        <strong>{notam.id || 'NOTAM'}</strong>
        <span>{formatNotamDate(notam.start)} → {formatNotamDate(notam.end)}</span>
      </div>
      {notam.schedule && <small>Horário: {notam.schedule}</small>}
      <p>{notam.text}</p>
    </article>
  );
}

export function NotamSection({ icao }) {
  const [state, setState] = useState({ loading: true, data: null, error: null });

  useEffect(() => {
    let active = true;
    setState({ loading: true, data: null, error: null });
    fetch(`/api/notam?icao=${encodeURIComponent(icao)}`, { signal: AbortSignal.timeout(20000) })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok) throw new Error(data?.error || 'Falha ao consultar NOTAMs.');
        return data;
      })
      .then((data) => active && setState({ loading: false, data, error: null }))
      .catch((error) => active && setState({ loading: false, data: null, error: error.message }));
    return () => { active = false; };
  }, [icao]);

  const { loading, data, error } = state;
  const consulted = data?.consultedAt
    ? new Date(data.consultedAt).toLocaleDateString('pt-BR') : null;

  return (
    <section className="data-section notam-section">
      <div className="section-title">
        <span><TriangleAlert size={13} /> NOTAMS VIGENTES</span>
        <a href="https://aisweb.decea.mil.br/?i=notam" target="_blank" rel="noreferrer" aria-label="Consultar NOTAMs no AISWEB"><ArrowUpRight size={14} /></a>
      </div>
      {loading && <p className="notam-note">Consultando NOTAMs no AISWEB...</p>}
      {error && <p className="notam-note">{error} Consulte diretamente no AISWEB.</p>}
      {data && !data.configured && (
        <p className="notam-note">
          Consulta automática aguardando a chave da API AISWEB (DECEA).
          {' '}<a href={data.sourceUrl} target="_blank" rel="noreferrer">Ver NOTAMs de {icao} no AISWEB</a>.
        </p>
      )}
      {data?.configured && data.notams.length === 0 && (
        <p className="notam-note">Sem NOTAM vigente para {icao} (consulta em {consulted}).</p>
      )}
      {data?.notams?.map((notam, index) => (
        <NotamItem key={notam.id || index} notam={notam} />
      ))}
      {data?.configured && data.notams.length > 0 && (
        <small className="notam-credit">
          Fonte: AISWEB/DECEA · atualizado em {consulted}{data.stale ? ' (última consulta válida)' : ''}
        </small>
      )}
    </section>
  );
}
