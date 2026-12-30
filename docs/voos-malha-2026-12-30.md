# Malha programada dos 12 regionais — reverificação 30/12/2026

Fontes: SIROS/ANAC API respondeu (`https://sas.anac.gov.br/sas/siros_api/api/voos?dataReferencia=DDMMAAAA`),
cruzado com FlightAware (janela 31/12/2026–20/01/2027 lida em 30/12/2026 15:04 -03) e imprensa.
Limitações: CSV SIROS deu timeout; FlightAware retornou HTTP 429 após a primeira janela.

Horários locais de cada aeroporto. Dias = dias de operação no aeroporto.

| Aeroporto | Rota | Voo | Dias | Horários |
|---|---|---|---|---|
| Aracati SBAC | Confins→Aracati→Fortaleza | AD 2580 Azul E195-E2 | Qui | 09:30–12:20 / 13:25–14:10 |
| Aracati SBAC | Fortaleza→Aracati→Confins | AD 2580 | Dom | 12:55–13:40 / 14:45–17:35 |
| Lençóis SBLE | Confins→Lençóis→Salvador | AD 4295/4249 Azul ATR72 | Qui | 08:35–11:00 / 11:30–12:30 |
| Lençóis SBLE | Salvador→Lençóis→Confins | AD 4295/4249 | Dom | 11:30–12:45 / 13:25–15:45 |
| Vilhena SBVH | Cuiabá↔Vilhena | AD 2638/2639 Azul E195-E2 | Ter, Qui | 12:10–13:20 / 14:05–15:10 |
| Vilhena SBVH | Cuiabá↔Vilhena | AD 2638/2639 Azul E195-E2 | Sáb | 12:15–13:25 / 14:10–15:15 |
| Vilhena SBVH | Viracopos↔Vilhena | AD 4808/4809 | Seg, Sex | 13:50–15:50 / 16:35–20:10 |
| Cacoal SSKW | Cuiabá↔Cacoal | AD 2650/2651 Azul E195-E2 | Ter, Qui | 12:10–13:40 / 14:25–15:45 |
| Cacoal SSKW | Cuiabá↔Cacoal | AD 2650/2651 Azul E195-E2 | Sáb | 12:20–13:50 / 14:35–15:55 |
| Cacoal SSKW | Viracopos↔Cacoal | AD 4790/4791 | Qua, Dom | 13:50–16:00 / 16:45–20:35 |
| Serra Talhada SNHS | Recife→Serra Talhada→Araripina | AD 5362 Azul Conecta C208 | Ter, Qui, Sáb | 09:00–10:40 / 11:05–12:10 |
| Araripina SNAB | Araripina→Recife | AD 5362 | Ter, Qui, Sáb | 12:40–15:15 |
| Garanhuns SNGN | Recife↔Garanhuns | AD 5102/5103 Azul Conecta C208 | Seg, Qua, Sex | 14:35–15:35 / 16:05–17:05 |
| Araguaína SWGN | Brasília→Palmas→Araguaína | G3 2166 Gol 737 | Qua, Sex, Dom (chega madrugada Seg, Qui, Sáb) | 21:55–23:15 / 23:55–00:50 |
| Araguaína SWGN | Araguaína→Palmas→Brasília | G3 2167 | Seg, Qui, Sáb | 02:50–03:45 / 04:40–06:00 |
| Paulo Afonso SBUF | — | sem voo regular confirmado | — | — |
| Barreirinhas SSRS | — | sem voo regular confirmado (Azul Conecta encerrou mar/2025) | — | — |
| São Raimundo Nonato SWKQ | — | sem voo regular confirmado (Azul suspensa mar/2025; sem retomada) | — | — |
| Porto Alegre do Norte SDH2 | — | sem voo regular confirmado | — | — |

Notas por aeroporto e sazonalidade de virada:
- Aracati (AD 2580) e Lençóis (AD 4295/4249): sem alteração (inclusive 31/12).
- Vilhena: Cuiabá Ter/Qui igual; sábado confirmado em 02, 09 e 16/01/2027 com +5 min (12:15–13:25 / 14:10–15:15). Viracopos Seg/Sex igual, sem voo em 01/01/2027, volta em 04/01.
- Cacoal: Cuiabá Ter/Qui a partir de 05/01/2027 com -10 min (12:10–13:40 / 14:25–15:45), sábado mantém 12:20–13:50 / 14:35–15:55; Viracopos Qua/Dom igual.
- Serra Talhada/Araripina (AD 5362): Ter/Qui/Sáb igual; sem sábado 02/01/2027 (redução da virada), volta em 05/01.
- Garanhuns (AD 5102/5103): Seg/Qua/Sex igual; sem 01/01/2027, normal desde 04/01.
- Araguaína: Gol via Palmas igual, exceto G3 2167 sai às 02:50 (não 02:45); opera na virada.
- Paulo Afonso, Barreirinhas, São Raimundo Nonato e Porto Alegre do Norte: sem voo regular confirmado, sem retomada.

Ajustes carregados no painel: Araguaína 02:50; Cacoal separado em Ter/Qui vs Sáb (27 → 29 pernas; Vilhena Ter/Qui vs Sáb já estava separado desde 13/12). Sazonalidades de 01–02/01/2027 documentadas acima, grade regular mantida.

Grade futura (não carregada no painel):
- Araguaína direto Brasília G3 1738/1739 já no SIROS fev/2027 (Seg, Ter, Qui, Sáb): fev 22:45–00:40 / 04:05–06:10; mar 22:45–00:30 / 04:30–06:10, coexistindo com via Palmas em 01/02 e sozinho em 02/03 — NÃO carregado ainda (grade futura, painel sem vigência; carregar perto de fev).
- Latam 10/08/2027 (Ter, Qui, Sáb, Dom 08:35–10:40 / 11:20–13:25): anunciado, não conferido no SIROS, não carregado.
