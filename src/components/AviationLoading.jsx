export function AviationLoading({ error, onRetry, onLogout }) {
  return (
    <main className="loading-shell" aria-live="polite">
      <div className="loading-card">
        <svg className="takeoff-scene" viewBox="0 0 320 180" role="img"
          aria-label="Avião decolando de um aeroporto">
          <circle className="takeoff-sun" cx="268" cy="38" r="16" />
          <path className="takeoff-cloud" d="M28 52h54M40 40h34" />
          <path className="takeoff-cloud takeoff-cloud-late" d="M196 66h48M208 55h28" />
          <path className="takeoff-tower" d="M52 148v-52M40 96h24l-4-14H44zM52 82V66" />
          <path className="takeoff-terminal" d="M78 148v-26h64v26M92 148v-12M110 148v-12M128 148v-12" />
          <path className="takeoff-path" d="M96 142C150 138 210 112 282 48" />
          <g className="takeoff-plane">
            <path d="M0 0l34-9-12 9 12 9z" />
            <path d="M12 0l-6-13 8 2 6 8M12 0l-6 13 8-2 6-8" />
          </g>
          <path className="takeoff-runway" d="M14 150h292" />
          <path className="takeoff-runway-marks" d="M34 158h26M84 158h26M134 158h26M184 158h26M234 158h26" />
        </svg>
        {error ? (
          <>
            <h1>Não foi possível carregar o painel</h1>
            <p role="alert">{error}</p>
            <div className="loading-actions">
              <button type="button" onClick={onRetry}>Tentar de novo</button>
              <button type="button" className="loading-secondary" onClick={onLogout}>Sair</button>
            </div>
          </>
        ) : (
          <>
            <h1>Preparando para decolagem</h1>
            <p>Carregando aeroportos, equipe e voos…</p>
            <div className="loading-bar" aria-hidden="true"><span /></div>
          </>
        )}
      </div>
    </main>
  );
}
