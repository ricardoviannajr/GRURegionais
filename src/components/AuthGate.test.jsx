import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { PasswordField } from './AuthGate.jsx';

describe('PasswordField', () => {
  it('starts hidden with an accessible show-password toggle', () => {
    const html = renderToString(
      <PasswordField value="segredo" onChange={() => undefined} autoComplete="current-password" />,
    );
    expect(html).toContain('type="password"');
    expect(html).toContain('aria-label="Mostrar senha"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('type="button"');
  });
});
