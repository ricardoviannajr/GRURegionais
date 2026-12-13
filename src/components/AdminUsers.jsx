import { useEffect, useState } from 'react';
import { createUser, deleteUser, listUsers, resetPassword, toggleActive } from '../lib/auth.js';

function UserRow({ user, busy, onAction }) {
  return (
    <li className="admin-user-row">
      <div>
        <strong>{user.username}</strong>
        <span>
          {user.role === 'admin' ? 'Administrador' : 'Usuário'}
          {user.active ? '' : ' · desativado'}
          {user.mustChangePassword ? ' · troca pendente' : ''}
        </span>
      </div>
      {user.role !== 'admin' ? (
        <div className="admin-user-actions">
          <button type="button" disabled={busy}
            onClick={() => onAction('reset', user.username)}>Resetar senha</button>
          <button type="button" disabled={busy}
            onClick={() => onAction('toggle', user.username, !user.active)}>
            {user.active ? 'Desativar' : 'Ativar'}
          </button>
          <button type="button" disabled={busy}
            onClick={() => onAction('delete', user.username)}>Excluir</button>
        </div>
      ) : null}
    </li>
  );
}

export function AdminUsers({ onClose }) {
  const [users, setUsers] = useState([]);
  const [username, setUsername] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function refresh() {
    setUsers(await listUsers());
  }

  useEffect(() => {
    refresh().catch((loadError) => setError(loadError.message));
  }, []);

  async function run(action) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await action();
      await refresh();
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusy(false);
    }
  }

  function submitCreate(event) {
    event.preventDefault();
    run(async () => {
      const created = await createUser(username);
      setUsername('');
      setMessage(`Acesso criado para ${created.username}. Ele entra com a senha inicial e troca no primeiro acesso.`);
    });
  }

  function handleAction(kind, target, active) {
    const actions = {
      reset: () => resetPassword(target)
        .then(() => setMessage(`Senha de ${target} resetada para a inicial.`)),
      toggle: () => toggleActive(target, active),
      delete: () => deleteUser(target),
    };
    if (kind === 'delete' && !window.confirm(`Excluir o acesso de ${target}?`)) return;
    run(actions[kind]);
  }

  return (
    <div className="admin-overlay" role="dialog" aria-modal="true" aria-label="Usuários">
      <section className="admin-card">
        <header>
          <h2>Usuários</h2>
          <button type="button" onClick={onClose} aria-label="Fechar">×</button>
        </header>
        <p>Somente o administrador concede acesso. Cada usuário novo entra com a
          senha inicial e é obrigado a trocar no primeiro acesso.</p>
        <form className="admin-create" onSubmit={submitCreate}>
          <input value={username} onChange={(e) => setUsername(e.target.value)}
            placeholder="novo usuário" autoCapitalize="none" required />
          <button type="submit" disabled={busy}>Conceder acesso</button>
        </form>
        {message ? <span className="auth-success" role="status">{message}</span> : null}
        {error ? <span className="auth-error" role="alert">{error}</span> : null}
        <ul className="admin-user-list">
          {users.map((user) => (
            <UserRow key={user.username} user={user} busy={busy} onAction={handleAction} />
          ))}
        </ul>
      </section>
    </div>
  );
}
