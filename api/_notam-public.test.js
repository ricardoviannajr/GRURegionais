import { describe, expect, it } from 'vitest';
import { fetchPublicNotams, parsePublicNotamsHtml } from './_notam-public.js';

const NOW = new Date('2026-12-13T23:00:00Z');
const HTML = `<h4><strong>NOTAM</strong> (3)</h4>
<div class="notam"><h5><a href="?i=notam&view=single&notam_id=1"><span class="badge badge-info">G2907/26</span></a></h5>
<div class="msg">Q) SBAZ/QLPAS/IV/BO /A /000/999/1130S06127W005 <br/>PAPI RWY 17 U/S <P>ORIGEM: SDIA 468784D1<br/></div>
<p class="mt-0 metadata"><i class="fa fa-calendar"></i> <span title="Período">26/11/26 17:25 a 26/12/26 21:00 UTC</span>
<i class="fa fa-clock"></i> DLY 1200-2200</p></div>
<div class="notam"><h5><span class="badge badge-success">G1000/26</span></h5>
<div class="msg">Q) SBAZ/QXXXX/IV/NBO/A/000/999<br/>PERM TEXT<br/></div>
<p class="mt-0 metadata"><span title="Período">29/11/26 03:00 a PERM</span></p></div>
<div class="notam"><h5><span class="badge badge-success">G0001/26</span></h5>
<div class="msg">Q) SBAZ/QXXXX/IV/NBO/A/000/999<br/>EXPIRED<br/></div>
<p class="mt-0 metadata"><span title="Período">01/11/26 03:00 a 30/11/26 23:59 UTC</span></p></div>`;

describe('parsePublicNotamsHtml', () => {
  it('extracts id, text, period and schedule, dropping expired', () => {
    const notams = parsePublicNotamsHtml(HTML, NOW);
    expect(notams).toHaveLength(2);
    expect(notams[0].id).toBe('G1000/26');
    expect(notams[0].end).toBe('PERM');
    const papi = notams.find((n) => n.id === 'G2907/26');
    expect(papi.text).toBe('PAPI RWY 17 U/S');
    expect(papi.start).toBe('2026-11-26T17:25:00.000Z');
    expect(papi.end).toBe('2026-12-26T21:00:00.000Z');
    expect(papi.schedule).toBe('DLY 1200-2200');
    expect(papi.url).toBe('https://aisweb.decea.mil.br/?i=notam&view=single&notam_id=1');
    expect(notams[0].url).toBeNull();
  });

  it('returns empty list for locality without NOTAM', () => {
    expect(parsePublicNotamsHtml('<h4><strong>NOTAM</strong> (0)</h4>', NOW)).toEqual([]);
  });

  it('throws on unexpected response (block/captcha page)', () => {
    expect(() => parsePublicNotamsHtml('<html>blocked</html>', NOW)).toThrow();
  });
});

describe('fetchPublicNotams', () => {
  it('posts the public locality form for one ICAO', async () => {
    let seen;
    const fetchImpl = async (url, options) => {
      seen = { url, body: String(options.body) };
      return { ok: true, text: async () => HTML };
    };
    const notams = await fetchPublicNotams('SSKW', fetchImpl, NOW);
    expect(seen.url).toContain('aisweb.decea.mil.br/?i=notam');
    expect(seen.body).toContain('icaocode=SSKW');
    expect(seen.body).toContain('busca=localidade');
    expect(notams).toHaveLength(2);
  });
});
