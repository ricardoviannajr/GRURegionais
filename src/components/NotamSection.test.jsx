import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { NotamItem, notamHref } from './NotamSection.jsx';

describe('NotamItem link direto AISWEB', () => {
  it('número do NOTAM abre a página do NOTAM no AISWEB em nova aba', () => {
    const url = 'https://aisweb.decea.mil.br/?i=notam&view=single&notam_id=13495630';
    const html = renderToString(
      <NotamItem notam={{ id: 'J1195/26', url, start: null, end: 'PERM', schedule: null, text: 'TESTE' }} />,
    );
    expect(html).toContain(`href="${url.replace(/&/g, '&amp;')}"`);
    expect(html).toContain('target="_blank"');
    expect(html).toContain('J1195/26');
  });

  it('sem url no cache antigo, cai para a consulta de NOTAM do AISWEB', () => {
    expect(notamHref({ id: 'J1195/26' })).toBe('https://aisweb.decea.mil.br/?i=notam');
  });
});
