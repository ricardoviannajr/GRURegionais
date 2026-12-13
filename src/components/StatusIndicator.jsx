import { useEffect, useRef, useState } from 'react';
import { statusModules } from '../lib/status.js';

// Indicador "verdinho" do topo: fechado mostra só ponto verde + Online;
// clique/toque abre o detalhe com a última atualização de cada módulo.
export function StatusIndicator({ meta, weatherAt }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const modules = statusModules(meta, weatherAt);
  return (
    <div className="status-indicator" ref={rootRef}>
      <button
        type="button"
        className="status-button"
        aria-expanded={open}
        aria-label="Online. Toque para ver a última atualização de cada módulo"
        onClick={() => setOpen((value) => !value)}
      >
        <i className="status-dot" />
        <span>Online</span>
      </button>
      {open && (
        <div className="status-popover" role="status">
          <strong>Última atualização</strong>
          {modules.length === 0 && <p>Sem registros de atualização ainda.</p>}
          <ul>
            {modules.map((module) => (
              <li key={module.label}>
                <span>{module.label}</span>
                <b>{module.value}</b>
              </li>
            ))}
          </ul>
          <small>NOTAMs coletados às 6h, 12h e 18h (Brasília).</small>
        </div>
      )}
    </div>
  );
}
