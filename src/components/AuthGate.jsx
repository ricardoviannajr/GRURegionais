import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { changePassword, fetchCurrentUser, login, logout } from '../lib/auth.js';
import brandLogo from '../../docs/docs_gru/gruregionais.png';

function AuthShell({ title, subtitle, children }) {
  return (
    <main className="auth-shell">
      <section className="auth-card">
        <img className="auth-logo" src={brandLogo} alt="GRU Regionais" />
        <h1>{title}</h1>
        <p>{subtitle}</p>
        {children}
      </section>
    </main>
  );
}

export function PasswordField(props) {
  const [visible, setVisible] = useState(false);
  const label = visible ? 'Ocultar senha' : 'Mostrar senha';
  return (
    <span className="password-field">
      <input {...props} type={visible ? 'text' : 'password'} />
      <button type="button" className="password-toggle" aria-label={label}
        aria-pressed={visible} title={label} onClick={() => setVisible(!visible)}>
        {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </span>
  );
}

function LoginForm({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      onLogin(await login(username, password));
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Acesso ao painel" subtitle="Entre com o usuário e a senha concedidos pelo administrador.">
      <form className="auth-form" onSubmit={submit}>
        <label>Usuário
          <input value={username} onChange={(e) => setUsername(e.target.value)}
            autoComplete="username" autoCapitalize="none" required />
        </label>
        <label>Senha
          <PasswordField value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password" required />
        </label>
        {error ? <span className="auth-error" role="alert">{error}</span> : null}
        <button type="submit" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </AuthShell>
  );
}

function ChangePasswordForm({ user, onChanged, onLogout }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (newPassword !== confirmation) {
      setError('A confirmação não confere com a nova senha.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      onChanged(await changePassword(currentPassword, newPassword));
    } catch (changeError) {
      setError(changeError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Troque sua senha"
      subtitle={`Olá, ${user.username}. No primeiro acesso, defina uma senha própria (mínimo de 8 caracteres).`}>
      <form className="auth-form" onSubmit={submit}>
        <label>Senha atual
          <PasswordField value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            autoComplete="current-password" required />
        </label>
        <label>Nova senha
          <PasswordField value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password" minLength={8} required />
        </label>
        <label>Confirmar nova senha
          <PasswordField value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            autoComplete="new-password" minLength={8} required />
        </label>
        {error ? <span className="auth-error" role="alert">{error}</span> : null}
        <button type="submit" disabled={busy}>{busy ? 'Salvando…' : 'Salvar nova senha'}</button>
        <button type="button" className="auth-secondary" onClick={onLogout}>Sair</button>
      </form>
    </AuthShell>
  );
}

export function AuthGate({ children }) {
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    fetchCurrentUser().then(setUser).catch(() => setUser(null));
  }, []);

  async function handleLogout() {
    await logout().catch(() => undefined);
    setUser(null);
  }

  if (user === undefined) {
    return <AuthShell title="Acesso ao painel" subtitle="Verificando sua sessão…" />;
  }
  if (!user) return <LoginForm onLogin={setUser} />;
  if (user.mustChangePassword) {
    return <ChangePasswordForm user={user} onChanged={setUser} onLogout={handleLogout} />;
  }
  return children(user, handleLogout);
}
