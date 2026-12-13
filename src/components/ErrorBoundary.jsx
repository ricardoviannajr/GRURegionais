import { Component } from 'react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error(JSON.stringify({ event: 'render_error', message: error?.message }));
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="loading-shell" aria-live="polite">
        <div className="loading-veil" />
        <section className="loading-content">
          <p className="loading-eyebrow">GRU REGIONAIS</p>
          <h1>Algo saiu da rota</h1>
          <p>O painel encontrou um erro ao abrir. Recarregue a página para tentar de novo.</p>
          <div className="loading-actions">
            <button type="button" onClick={() => window.location.reload()}>Recarregar</button>
          </div>
        </section>
      </main>
    );
  }
}
