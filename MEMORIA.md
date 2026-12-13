# Ponto de Controle de Desenvolvimento: GRURegionais

STATUS: PAINEL WEB REGIONAL IMPLEMENTADO

## Contexto e Objetivo
- Coleta e estruturação de dados aeronáuticos oficiais dos 12 aeroportos regionais (Programa AmpliAR / GRU Airport) via base pública do DECEA / AISWEB.
- Resolução e validação cadastral de códigos ICAO, pistas, cabeceiras, PCN, frequências de comunicação e regras de operação.

## Decisões Técnicas e Entregas
- Criado diretório `docs/aisweb/` com a base aeronáutica oficial:
  - `aerodromos_aisweb.json`: Dataset padronizado contendo dados de pista, PCN, coordenadas, elevação, órgãos ATS/CINDACTA e frequências de rádio.
  - `01_fichas_aeronauticas_aisweb.md`: Relatório técnico executivo com tabela comparativa de pistas, fichas individuais e notas de padronização ICAO (Barreirinhas SSRS vs SBRR; São Raimundo Nonato SWKQ vs SWSR; Porto Alegre do Norte SDH2 vs SWPQ).
- Atualizado `docs/ampliar/aeroportos_dados.json` com mapeamento cruzado (`icao_aisweb`).
- Atualizado `README.md` com a nova estrutura de documentação e tabela de referência.

## Próximos Passos
- Validar a interface no navegador e alinhar o modo de persistência antes do uso multiusuário em pasta compartilhada.
- O painel estático usa React/Vite, base local AISWEB, clima Open-Meteo e tiles Esri World Street Map.
- Clique no fundo do mapa não altera a ficha; sem controle para deixá-la vazia; ao selecionar GRU, aparece orientação neutra sem dados do terminal.
- Título “Cobertura nacional” deslocado para não sobrepor os controles de zoom.
- Cabeçalho do painel agora usa “Aeroportos Regionais”, sem selo de contagem.
- Classificação dos regionais: AP-0 (SBUF, SWKQ, SDH2) em amarelo; demais AP-1 em vermelho, no mapa e ao lado de ICAO/IATA.
- Colaboradores reposicionados para aparecerem imediatamente acima do investimento estimado.
- Cadastro de 24 colaboradores com lotação/função identificadas e exibidas por aeroporto; Humberto e Lucas Luz em Garanhuns, Pedro em Paulo Afonso.
- Cadastro de 17 trechos aéreos na seção “Voos”, antes do AISWEB; cada ficha mostra apenas trechos associados ao ICAO e mantém a lista vazia sem voos. Horários sem data informada.
- Itinerários, dados pessoais e detalhes operacionais sensíveis do DOCX não são incluídos no painel.
- Popup alterna a camada do mapa entre ruas Esri e imagem de satélite, centralizando o aeroporto; tile de Paulo Afonso validado com HTTP 200.
- Corrigida colisão entre ícone lucide `Map` e o construtor global `Map` no módulo do mapa; teste de importação evita falha de inicialização.
- Cabeçalho usa `docs/docs_gru/gruregionais.png` como wordmark oficial.
- Marcadores do mapa exibem etiquetas ICAO fixas, priorizando o código oficial AISWEB.
- Legenda dos marcadores regionais simplificada para “Regionais”.
- Rodapé sem contagem redundante; layout bloqueia rolagem da página e mantém rolagem vertical no painel lateral em telas estreitas.
- A ficha não inclui edição de status ou observações; o painel permanece dedicado a AISWEB, equipe, investimento e clima.
- `npm test`, `npm run build` e `npm audit` aprovados após atualização do Vitest.
- Login com usuário e senha implementado: Vercel Function `api/auth.js`, usuários em Blob privado, hash scrypt, cookie de sessão assinado (12h), lockout após 5 falhas. Admin é o primeiro usuário (bootstrap com `INITIAL_PASSWORD` da env); só o admin cria acessos pela área Usuários; cada usuário novo entra com a senha inicial e troca no primeiro acesso.
- Migração para Neon (Postgres free) preparada em 13/12/2026, aprovada por Ricardo: tabelas `users`/`airports`/`collaborators`/`flights`, `api/data.js` autenticado, frontend sem dados no bundle (`src/data` removido), usuários legados do Blob importados na primeira leitura preservando hash/troca pendente, seed idempotente em `scripts/seed-neon.mjs` a partir de `api/_seed-data.js` (local, fora do Git). Integração Neon instalada por Ricardo em 13/12/2026 (`DATABASE_URL` Production+Preview, sensitive) e deploy da migração publicado (READY): site 200, `/api/data` e `me` sem login retornam 401, bundle público sem nomes de colaboradores (0/24). Seed dos dados e importação de usuários rodam no primeiro acesso autenticado; verificação completa (login admin, usuário de teste, dados) e redeploy sem `api/_seed-data.js` pendentes do primeiro login/troca de senha do admin.
- Botão mostrar/ocultar senha (olho) em todos os campos de senha (login e troca obrigatória: atual, nova e confirmação) em 13/12/2026, a pedido de Ricardo: componente `PasswordField` em `AuthGate.jsx`, aria-label pt-BR, testes 22/22, deploy READY verificado em produção (toggle no bundle, `/api/data` sem login 401). Seed `api/_seed-data.js` mantido no deploy até o primeiro login do admin.
- Correção pós-login em 13/12/2026: após primeiro login/troca de senha do admin, a página não abria. Causa: com dados assíncronos do Neon, o mapa montava antes de `/api/data` responder, com zero aeroportos; Leaflet `fitBounds` com bounds vazios lança "Bounds are not valid" e derrubava a tela. Correção: mapa só monta com aeroportos carregados (placeholder "Carregando mapa…"), bounds nulos tratados no RegionalMap, acessos a `aisweb`/`apClass` endurecidos e parse de `aisweb` string no `rowToAirport`. Testes 23/23, deploy READY verificado (site 200, `/api/data` sem login 401, bundle sem nomes). Seed mantido no deploy até confirmar dados populados no Neon e remover `api/_seed-data.js`.
- Loading infinito pós-login investigado em 13/12/2026: Neon já populado (13 aeroportos, 24 colaboradores, 17 voos) e `/api/data` autenticado respondendo 200 em ~1,9s (usuário de teste criado via endpoint temporário de diagnóstico protegido, removido depois junto com o usuário). A primeira carga semeou 54 registros em sequência (~8s) e o frontend não tinha timeout nem tela de erro. Correções: consultas de dados em paralelo, timeout de 20s no fetch com validação de lista vazia, tela de carregamento temática de aviação (avião decolando em loop, `prefers-reduced-motion`) que vira erro com "tentar de novo", deploy final sem `api/_seed-data.js` e sem endpoint de diagnóstico. Testes 25/25, deploy READY verificado (site 200, `/api/data` sem login 401, diag 404).
- Tela branca pós-login corrigida em 13/12/2026 (causa raiz reproduzida em Chromium com dados reais): na transição loading -> painel, o WeatherCard recebia clima ainda não buscado (`data: null`, `loading: false`) e quebrava com `temperature_2m` de null; sem barreira de erro, a árvore React inteira desmontava (tela cinza). Correções: guarda no WeatherCard, validação em `fetchWeather`, `ErrorBoundary` global com botão Recarregar, placeholder no `index.html`, HTML `no-cache` + assets imutáveis via `vercel.json`. Tela de carregamento refeita com imagem gerada de aeroporto ao amanhecer (`src/assets/loading-aeroporto.webp`, 80 KB, Ken Burns, véu escuro, barra de progresso) após Ricardo rejeitar o pictograma SVG. Testes 27/27 com regressão do estado de clima; painel renderizando com dados reais verificado em navegador headless.
