import loadingImageBase64 from '../assets/loading-aeroporto.b64?raw';

const loadingImage = `data:image/webp;base64,${loadingImageBase64}`;

export function AviationLoading({ error, onRetry, onLogout }) {
  return (
    <main className="loading-shell" aria-live="polite">
      <img className="loading-bg" src={loadingImage} alt="" aria-hidden="true" />
      <div className="loading-veil" />
      <section className="loading-content">
        <p className="loading-eyebrow">GRU REGIONAIS · 12 AEROPORTOS</p>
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
            <h1>Preparando o painel…</h1>
            <p>Carregando aeroportos, equipe e voos.</p>
            <div className="loading-bar" aria-hidden="true"><span /></div>
          </>
        )}
      </section>
    </main>
  );
}
