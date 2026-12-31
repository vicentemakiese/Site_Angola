# Kuteka — Auditoria final de implementação

**Data:** 31 de Dezembro de 2026, hora de Luanda (UTC+1)  
**Âmbito:** auditoria de leitura. Sem publicação, sem merge, sem migração remota, sem alteração de RBAC/RLS, sem alteração de regras comerciais.  
**Aplicação publicada na Beta:** `f7f7a75df18c763fa9d890d9578c8ac1e7c5a431`  
**Ramo documental antes desta revisão:** `1c4c3bb7c0a1f744349cbe5bd1fedefd3ed48533`  
**Branch:** `grok/final-kuteka-completion`  
**PR:** [#84](https://github.com/vicentemakiese/Site_Angola/pull/84) aberta, não fundida  
**`origin/main`:** `450894f25e6692ca8889a1519927de127fd5da57`

## Resumo executivo

A Kuteka, neste commit e na Beta viva, é uma plataforma Beta pública com autenticação, papéis, inventário, mercado, confiança, contratos, mensagens, prestadores, KOCC, Founder Center, Super, ledger e Kuteka Pay em sandbox. A arquitectura institucional pedida nas listas — Founder Center consolidado, Growth Engine, Pay real, cockpit de TI, assistência de procura persistente, disponibilidade inteligente completa e biblioteca institucional com leitura obrigatória — não está concluída.

O trabalho técnico autorizado mais recente está publicado só na Beta: limpeza da home do Cliente, marca VISTO e anúncios móveis no fluxo. A produção `kutekalink.com` e `main` não foram alterados nesta auditoria.

Uma recomendação só é CONCLUÍDA E VALIDADA quando há evidência de comportamento real. Código, botão, página, migração local ou documento não bastam. O GET desta revisão confirmou a Beta e a produção. O reteste autenticado de clique não foi repetido: não havia sessão assinada disponível e não foi usada palavra-passe. As alterações da home já validadas ao vivo no mesmo commit, com o Last-Modified inalterado, não são listadas como pendentes.

A matriz corrigida tem 867 linhas. Cada linha é uma recomendação distinta. Linhas que juntavam recomendações diferentes foram separadas. O texto de R0002 foi reposto a partir da página legível: «ID Requisito O que entendeste». Contagens: CONCLUÍDA E VALIDADA 8; IMPLEMENTADA, MAS NÃO VALIDADA 31; PARCIALMENTE IMPLEMENTADA 264; NÃO IMPLEMENTADA 150; DOCUMENTADA, MAS NÃO IMPLEMENTADA 121; PENDENTE DE DECISÃO DO FOUNDER 28; PENDENTE DE TERCEIROS 33; FORA DO ÂMBITO ACTUAL 202; BLOQUEADA POR AUTORIZAÇÃO 0; BLOQUEADA POR CREDENCIAIS 30; SUPERADA OU SUBSTITUÍDA 0. Cada Estado actual, Implementação, Evidência e Pendência responde à recomendação dessa linha. R0019 regista ProviderAdsClient.tsx, ads.ts e a falta de bloqueio de anúncios sem relação com habitação. 139 linhas ainda partilham Estado actual com outra linha, e essas partilhas são cópias do mesmo pedido em mais do que um documento. As 8 linhas concluídas são só a home já validada ao vivo. Quando o código ou o ecrã existe e o teste ao vivo não foi feito, a linha fica IMPLEMENTADA, MAS NÃO VALIDADA ou BLOQUEADA POR CREDENCIAIS. Nenhuma linha usa pesquisa de palavras como prova de ausência. FORA DO ÂMBITO ACTUAL fica só para regra de método, estratégia pura, ou evolução que a própria fonte adia. R0035, R0264 e R0053 estão PARCIALMENTE IMPLEMENTADA. R0162 está NÃO IMPLEMENTADA. Estado actual e Evidência registam o achado e não repetem o pedido. Detalhe em `KUTEKA_RECOMMENDATIONS_TRACEABILITY_MATRIX.md`.

A matriz de 13 467 fragmentos do commit `227d4b33` foi substituída. Essa matriz cortava frases, repetia cabeçalhos e usava o mesmo estado anterior em todas as linhas.

## Estado de referência reconfirmado

| Superfície                                                | Resultado do GET fresco                                                       | Hora                   |
| --------------------------------------------------------- | ----------------------------------------------------------------------------- | ---------------------- |
| Beta `https://kuteka-beta.onrender.com/`                  | HTTP 200; Last-Modified `Thu, 31 Dec 2026 07:10:02 UTC`                       | GET às 12:06 Luanda    |
| Beta `/health.json`                                       | HTTP 200; Last-Modified `Thu, 31 Dec 2026 07:10:02 UTC`; `status: ok`         | 08:10 Luanda           |
| Beta `/app`                                               | HTTP 200; Last-Modified `Thu, 31 Dec 2026 07:10:01 UTC` (casca HTML estática) | 08:10 Luanda           |
| Produção `https://kutekalink.com/`                        | HTTP 200; Last-Modified `Wed, 30 Dec 2026 20:31:39 UTC`                       | GET às 12:06 Luanda    |
| Produção `/health.json`                                   | HTTP 200; Last-Modified `Wed, 30 Dec 2026 20:31:39 UTC`                       | 21:31 Luanda, 30 Dez   |
| Aplicação publicada na Beta                               | `f7f7a75df18c763fa9d890d9578c8ac1e7c5a431`                                    | build das 08:10 Luanda |
| `origin/grok/final-kuteka-completion` antes desta revisão | `1c4c3bb7c0a1f744349cbe5bd1fedefd3ed48533`                                    | só documentos          |
| `origin/main`                                             | `450894f25e6692ca8889a1519927de127fd5da57`                                    | inalterado             |
| PR 84                                                     | aberta, não fundida, título preservado                                        | —                      |

O GET desta revisão confirmou de novo os Last-Modified da Beta e da produção. Não houve publicação. O commit desta revisão é o commit que contém estes relatórios.

## Fontes lidas

### Ficheiro pedido e ausente

O ficheiro `2_Lista de recomendações.pdf` não existe nesta máquina. A pesquisa encontrou apenas a versão comprimida. A versão comprimida não é o original não comprimido.

### Ficheiros efectivamente lidos, página a página

| Ficheiro                                                                        | Páginas          | Páginas sem texto legível                                                 |
| ------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------- |
| `1_Lista de recomendações Kuteka_compressed.pdf`                                | 129              | nenhuma                                                                   |
| `2_Lista de recomendações_compressed.pdf`                                       | 205              | 69 e 71 sem camada de texto; 70 só com um carácter; lidas visualmente     |
| `3_Lista de recomendações_compressed.pdf`                                       | 157              | nenhuma                                                                   |
| `Lista de recomendações Kuteka_maxima atenção e importância.pdf`                | 442              | 180 sem camada de texto; 179 e 180 lidas visualmente                      |
| `Lista de recomendações Kuteka_maxima atenção e importância.docx` (30 Set 2026) | 446 páginas Word | lido por extracção Word                                                   |
| `revisão da Lista de Recomendações para o Grok.pdf`                             | 497              | 126, 137 e 139 sem camada de texto; 138 só um carácter; lidas visualmente |
| `revisão da Lista de Recomendações para o Grok.docx`                            | 497 páginas Word | lido por extracção Word                                                   |

As páginas sem camada de texto foram renderizadas e lidas visualmente.

- Parte 2, página 69: dois anúncios de arrendamento. Vivenda T3 no Bairro Azul, 1.300.000,00 AOA/mês, cliente paga 50% dos serviços dos corretores. Apartamento T2 na Prenda/Lote 15, renda 150 mil kz fixo, prestação de serviços 5.000 kzs, «Pagamento 12 meses» sublinhado.
- Parte 2, página 70: anúncio «ALUGA-SE UMA T1 SAMBA», 50 mil, 3 mil de deslocação, 1 mês do cliente, quintal individual fechado com alpendre.
- Parte 2, página 71: conversa WhatsApp de venda de casa V5+1 com terraço em Talatona, preço escrito de forma inconsistente, taxa de serviço 5 mil kzs.
- Máxima atenção, página 179: os mesmos anúncios de arrendamento das páginas 69 e 70 da parte 2.
- Máxima atenção, página 180: a mesma conversa WhatsApp da página 71 da parte 2.
- Revisão, página 126: duas capturas da Plataforma Kuteka em modo Superadministrador, com contadores de Administração e de Receita, incluindo Utilizadores 15, Patrimónios activos 35, Inventário Beta 35 e cobranças capturadas 30 000 Kz.
- Revisão, página 137: os mesmos dois anúncios da página 69 da parte 2.
- Revisão, página 138: o mesmo anúncio T1 Samba.
- Revisão, página 139: a mesma conversa WhatsApp de venda.

A lista pede usar estes exemplos e melhorar a publicação. Isso não foi retestado no formulário real nesta sessão.

### Sobreposição das partes comprimidas

As três partes comprimidas são recortes das listas longas, não um documento autónomo.

- Parte 1 (129 págs.): sobretudo o PDF de máxima atenção.
- Parte 2 (205 págs.): Founder Management, pacotes profissionais, operação, acesso, procura persistente, comissões e prestadores.
- Parte 3 (157 págs.): identidade dos fundadores, inventário Beta, feedback, Growth, biblioteca institucional e protocolo de execução.

Quando o mesmo texto aparece em mais do que um documento, a matriz conserva uma linha e cita todas as fontes e páginas.

### Diferenças PDF / DOCX

- O DOCX de máxima atenção (30 Set 2026, 446 págs.) é posterior ao PDF (28 Ago 2026, 442 págs.). As diferenças observadas são de formatação, tabelas e marcas visuais. Não se afirma identidade palavra a palavra.
- O DOCX da revisão tem 497 páginas, como o PDF. A revisão acrescenta notas do Founder dirigidas ao Grok, o cockpit de TI, a disponibilidade inteligente e o protocolo de autonomia.

### Documentos do repositório

Foram consultados `docs/product/`, `docs/operations/`, `docs/help/`, o paper de Growth, `PENDING_FOUNDER_DECISIONS.md` e o relatório `client-home-cleanup-beta-report.md` da validação ao vivo da home.

## Método de classificação

Natureza: Funcionalidade, arquitectura, estratégia, política ou documentação.  
Sugestões estratégicas não foram convertidas em funcionalidades obrigatórias. Um pedido de documento não foi tratado como funcionalidade de produto em falta, salvo quando a fonte pede uma capacidade operacional. FORA DO ÂMBITO ACTUAL foi reservado a regra de método, estratégia pura, ou evolução que a própria fonte adia. Se o texto diz que a plataforma, o sistema ou o Founder Center deve dar uma capacidade, a linha foi confrontada com o código e classificada pelo resultado.

Classificações usadas, uma por linha: CONCLUÍDA E VALIDADA; IMPLEMENTADA, MAS NÃO VALIDADA; PARCIALMENTE IMPLEMENTADA; NÃO IMPLEMENTADA; DOCUMENTADA, MAS NÃO IMPLEMENTADA; BLOQUEADA POR AUTORIZAÇÃO; PENDENTE DE DECISÃO DO FOUNDER; PENDENTE DE TERCEIROS; BLOQUEADA POR CREDENCIAIS; SUPERADA OU SUBSTITUÍDA; FORA DO ÂMBITO ACTUAL.

Cada linha nomeia o estado anterior, o estado actual, a implementação, a evidência, os testes, o resultado, a pendência e a dependência da verificação desse item.

## Leitura por domínio

### Home do Cliente, VISTO e anúncios

Já validado ao vivo no commit `f7f7a75d`, e não reaberto: logótipo institucional mantido; quatro cartões da home removidos; cartão de boas-vindas removido; linha «Novos patrimónios disponíveis»; explicação do anúncio removida; pesquisa principal mantida; VISTO depois de abrir o detalhe; anúncios móveis no fluxo; rail de desktop preservado.

**VISTO.** O detalhe chama `rememberListingViewed` ao abrir o anúncio. O histórico fica no `localStorage` do browser, chave `kuteka.listingViews.v1.<userId>`, com o identificador do anúncio. Não há registo de servidor por conta. A conta Founder `vicentemakiesejb81@gmail.com` não é escrita.

**Anúncios.** A duração comercial da campanha vem de `finance_campaigns.starts_at` e `ends_at`. A rotação técnica é `PREMIUM_AD_ROTATION_MS_DEFAULT = 90_000` (90 segundos), limitada a 60–120 segundos. A cadência móvel é: primeiro anúncio após 2 listagens, depois a cada 4. Não existe temporizador de 90 minutos no código nem nas listas-fonte lidas. As linhas de controlo comercial e de publicidade, incluindo R0405 e R0406, registam essa distinção.

### Founder Center

Existem superfícies separadas: `/app/fundador` (`FounderCenterClient`) e `/app/super`. Não há uma vista executiva única com aprofundamento até ao dado de origem. Classificação: PARCIALMENTE IMPLEMENTADA.

### Governação e delegações

A migração `0052` cria `user_permission_grants`, concessão, revogação e auditoria. Não há `expires_at` nos grants de permissão. O menor privilégio, a delegação temporária, a revogação, a auditoria, a sucessão e o relatório de delegações são linhas distintas. `delegation.ts` limita os códigos delegáveis. A revogação está no código e não foi retestada: IMPLEMENTADA, MAS NÃO VALIDADA. O prazo automático está em falta: NÃO IMPLEMENTADA. R0053 pede distinguir cargo, função, responsabilidade, autoridade, permissão e delegação. O modelo actual tem papéis e grants e não separa os seis conceitos: PARCIALMENTE IMPLEMENTADA. R0162 pede que um administrador não execute em silêncio um pedido sensível informal. Esse processo não existe: NÃO IMPLEMENTADA.

### Disponibilidade e observação do parceiro

`ActivatePropertyForm.tsx` tem «Disponível a partir de», «Nota de disponibilidade» e «Notas (opcional)». `expected_available_on` e `availability_note` existem. Não há um campo chamado observação do Parceiro Patrimonial. O motor completo de pré-alocação, alertas ao PP e cadeia de mudança da KAI não está feito. Classificação: PARCIALMENTE IMPLEMENTADA para os campos; o sistema completo continua em falta.

### Procura persistente, cockpit de TI e frase de mudança

A Assistência de Procura Persistente configurável não existe. `AssistedLocationPanel.tsx` trata localização assistida. `/app/encontrar-casa` é pesquisa prioritária em sandbox. R0264 pede os níveis Standard, Premium e Persistent Search Assistance: PARCIALMENTE IMPLEMENTADA, porque a pesquisa prioritária existe e os três níveis não. R0719 pede o mecanismo com período configurável, histórico, auditoria, verificações cumulativas e sem estatuto Premium: NÃO IMPLEMENTADA. Não há rota de Técnico de TI. A frase «A sua próxima casa pode já estar na Kuteka» não está na aplicação. Classificação da assistência persistente e do cockpit de TI: NÃO IMPLEMENTADA. R0035 pede Lead ID e o ciclo até ao contrato. A migração `0048` só atribui `assigned_agent_id`: PARCIALMENTE IMPLEMENTADA.

### KAI, Growth, Pay e documentos

A KAI existente é regra e apoio. Não decide pelo Founder. O paper de Growth declara ausência de implementação funcional. A migração `0042` força sandbox. O registo ADVICE existe como spec e não como operação. A biblioteca institucional com leitura obrigatória não é o centro `/app/ajuda`.

### Segurança, BCP/DRP e terceiros

Há RBAC e RLS nas migrações. Esconder um botão não é controlo de acesso. Esta auditoria não alterou RLS e não executou a bateria negativa autenticada. BCP e DRP v0.9 existem; o drill de restauro continua pendente. Pay real, custódia, AGT, advogado e contabilista continuam dependentes de decisão e de validação externa.

## O que esta auditoria não fez

- Não publicou a Beta nem a produção.
- Não fundiu a PR 84 e não alterou `main`.
- Não correu migrações remotas.
- Não usou a conta Founder.
- Não introduziu palavra-passe. Testes que a exigissem ficam BLOQUEADA POR CREDENCIAIS.
- Não reabriu a implementação da home.
- Não alterou código da aplicação.

## Conclusão

A Beta no commit `f7f7a75d` está publicada e o GET confirma o Last-Modified de 31 Dez 2026 07:10:02 UTC. A home autorizada permanece a referência viva. O restante das listas é estratégia, política, documentação, decisão do Founder, validação de terceiros, implementação parcial, capacidade em falta, ou teste autenticado bloqueado por credenciais.

Os outros três documentos desta auditoria detalham a matriz, as lacunas e o QA.

## Passagem de implementação — 31 Dez 2026, hora de Luanda

Esta passagem reutilizou o canal `beta_feedback`. Não criou um sistema paralelo. Não aplicou migração remota. Não alterou RBAC/RLS. Não fundiu a PR 84. Não alterou `main`. A comparação prévia está em `docs/engineering/FEEDBACK_TI_COMPARISON_2026-12-31.md`.

### A. Beta Feedback & Product Insights

- **Recomendação original:** canal de feedback visível, categorias distintas, captura opcional, inbox de produto, ciclo de estados e contexto mínimo. Pedido do Founder «KUTEKA — IMPLEMENTAÇÃO DO SISTEMA DE FEEDBACK E ESTRUTURA OPERACIONAL DE TI»; matriz R0495, R0496 e Sprint B/C de feedback.
- **Fonte e secção:** pedido desta tarefa; `3_Lista de recomendações_compressed.pdf` p. 36–37; revisão para o Grok p. 347–348; `docs/engineering/GOV_BETA_FEEDBACK_WORKFLOW_REQUIREMENTS.md`.
- **Estado anterior:** formulário com quatro kinds; topbar só com ícone «Feedback»; inbox «Painel Beta»; estados sem ACEITE/VALIDADO/FECHADO/REJEITADO; capturas recusadas.
- **Estado actual:** UI local com «Enviar Feedback», seis categorias, identificador após envio, inbox «FEEDBACK & PRODUCT INSIGHTS», filtros e totais. Persistência live de UX/pedido usa `page_context.category` sobre kinds existentes. Estados novos, kinds `ux`/`pedido` e capturas ficam na migração local `0066`, não aplicada.
- **Componentes existentes:** `BetaFeedbackForm.tsx`, `BetaPanelSection.tsx`, `AdminBetaInboxPanel.tsx`, migrações `0035`/`0043`–`0046`/`0059`.
- **Componentes criados ou alterados:** formulário, inbox, filtros, rótulos, sanitizer, `ItRoutingPanel.tsx`, `TopbarActions.tsx`, `HelpCenterClient.tsx`, copy i18n, migração local `0066`.
- **Testes executados:** 29 testes unitários de status, kind, categoria, sanitizer, inbox e KAI, todos passaram. Página pública `/documentacao` aberta em 1366, 390 e 320. `/app/ajuda` redireccionou para login. Sem palavra-passe.
- **Resultado:** PARCIALMENTE IMPLEMENTADA. A UI local avançou. A Beta publicada ainda não foi revalidada com este código. O percurso autenticado fica BLOQUEADA POR CREDENCIAIS.
- **Pendências:** aplicar `0066` só com autorização; storage privado de capturas; estados novos na base live; reteste autenticado.
- **Dependências:** autorização de migração; autorização de RLS de storage; sessão de teste já aberta.

### B. IT & Technology Cockpit / IT Team Management

- **Recomendação original:** cockpit de TI, técnico que não seja Super Admin, tickets, equipa e ajudantes. Matriz R0688 e seguintes; revisão para o Grok p. 148 e seguintes.
- **Fonte e secção:** pedido desta tarefa; revisão da Lista de Recomendações para o Grok.pdf p. 148–157.
- **Estado anterior:** sem rota de Técnico de TI, sem tickets, sem papel de TI.
- **Estado actual:** fila «Encaminhamento técnico» reutiliza a inbox `beta_feedback` e o acesso ops já existente. Não há papel de TI. Não há cockpit completo. Atribuir tarefa não concede permissões.
- **Componentes existentes:** Admin Hub, KOCC, `admin.panel`, `finance.manage`.
- **Componentes criados ou alterados:** `ItRoutingPanel.tsx`, `AdminItRoutingLoader.tsx`.
- **Testes executados:** filtro `tecnico_aberto` nos testes de inbox. Ecrã autenticado não aberto.
- **Resultado:** PARCIALMENTE IMPLEMENTADA só na fila técnica ops. O cockpit, o papel de TI, os tickets próprios e os ajudantes continuam NÃO IMPLEMENTADA / BLOQUEADA POR AUTORIZAÇÃO.
- **Pendências:** decisão e autorização RBAC para papel de TI; não alargar permissões.
- **Dependências:** Founder; RBAC/RLS. Supervisor já tem `admin.panel` e por isso já lê a inbox global; restringir esse âmbito exige autorização de RLS.
