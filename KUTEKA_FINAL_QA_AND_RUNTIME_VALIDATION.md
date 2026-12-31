# Kuteka — QA final e validação em runtime

**Data:** 31 de Dezembro de 2026, hora de Luanda (UTC+1)  
**Aplicação publicada na Beta:** `f7f7a75df18c763fa9d890d9578c8ac1e7c5a431`  
**Ramo documental antes desta revisão:** `1c4c3bb7c0a1f744349cbe5bd1fedefd3ed48533`

## Resumo executivo

O runtime foi reconfirmado por GET nesta revisão, às 12:06 Luanda. A Beta responde com Last-Modified `Thu, 31 Dec 2026 07:10:02 UTC` (08:10 Luanda) e continua a servir a aplicação `f7f7a75d`. A produção responde com Last-Modified `Wed, 30 Dec 2026 20:31:39 UTC` (21:31 Luanda, 30 Dez). `main` continua em `450894f2`. A PR 84 continua aberta e não fundida. O head documental antes desta revisão é `1c4c3bb7`, não `f7f7a75d`.

Esta sessão não repetiu o percurso autenticado de clique. Não havia sessão assinada disponível para este agente e não foi introduzida palavra-passe. A matriz tem 31 linhas IMPLEMENTADA, MAS NÃO VALIDADA, porque o código ou o ecrã existe e o clique não foi repetido, e 30 linhas BLOQUEADA POR CREDENCIAIS, quando a prova restante exige sessão e não pôde ser fechada só com a leitura do código. As 8 linhas da home permanecem CONCLUÍDA E VALIDADA pela validação ao vivo anterior no build inalterado. Contagens da matriz: CONCLUÍDA E VALIDADA 8; IMPLEMENTADA, MAS NÃO VALIDADA 31; PARCIALMENTE IMPLEMENTADA 264; NÃO IMPLEMENTADA 150; DOCUMENTADA, MAS NÃO IMPLEMENTADA 121; PENDENTE DE DECISÃO DO FOUNDER 28; PENDENTE DE TERCEIROS 33; FORA DO ÂMBITO ACTUAL 202; BLOQUEADA POR AUTORIZAÇÃO 0; BLOQUEADA POR CREDENCIAIS 30; SUPERADA OU SUBSTITUÍDA 0. R0019, R0242, R0038, R0073 e R0138 respondem ao pedido de cada linha. R0719 e R0265 estão NÃO IMPLEMENTADA e registam o período configurável, Feature Management, histórico, auditoria, verificações cumulativas e a ausência de estatuto Premium. R0255 regista que o prazo configurável da recuperação de procura também não existe.

As alterações da home já validadas ao vivo no mesmo commit, com o mesmo Last-Modified, não são reabertas e não são listadas como pendentes.

## GET fresco

| Pedido                                         | HTTP | Last-Modified                 | Nota                                     |
| ---------------------------------------------- | ---- | ----------------------------- | ---------------------------------------- |
| `https://kuteka-beta.onrender.com/`            | 200  | Thu, 31 Dec 2026 07:10:02 UTC | 08:10 Luanda                             |
| `https://kuteka-beta.onrender.com/health.json` | 200  | Thu, 31 Dec 2026 07:10:02 UTC | `status: ok`, modo static                |
| `https://kuteka-beta.onrender.com/app`         | 200  | Thu, 31 Dec 2026 07:10:01 UTC | casca HTML; não prova a home autenticada |
| `https://kutekalink.com/`                      | 200  | Wed, 30 Dec 2026 20:31:39 UTC | 21:31 Luanda, 30 Dez                     |
| `https://kutekalink.com/health.json`           | 200  | Wed, 30 Dec 2026 20:31:39 UTC | produção inalterada                      |

O HTML público da landing mostra a mensagem de Beta. Isso não distingue a home do Cliente.

## Git e PR

| Referência                                                | SHA ou estado                                                                           |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Aplicação publicada na Beta                               | `f7f7a75df18c763fa9d890d9578c8ac1e7c5a431`                                              |
| `origin/grok/final-kuteka-completion` antes desta revisão | `1c4c3bb7c0a1f744349cbe5bd1fedefd3ed48533`                                              |
| `origin/main`                                             | `450894f25e6692ca8889a1519927de127fd5da57`                                              |
| PR 84                                                     | aberta, não fundida, título «Reorganize Client home around search, tiles, and listings» |

Os relatórios são commits documentais. Não alteram a aplicação publicada. A Beta viva continua a servir o build de `f7f7a75d`.

## O que já estava validado ao vivo

Fonte: relatório `client-home-cleanup-beta-report.md`, sessão de teste `vicentemakiesejb@yahoo.fr`, depois da publicação de `f7f7a75d`, cerca das 08:15 Luanda de 31 Dez 2026. O GET desta auditoria confirma que a Beta ainda serve esse Last-Modified.

Validado então, e não reaberto:

- logótipo institucional mantido
- quatro cartões da home removidos
- cartão de boas-vindas removido
- linha «Novos patrimónios disponíveis»
- explicação do anúncio removida
- pesquisa principal mantida
- VISTO depois de abrir o detalhe
- anúncios móveis no fluxo da listagem
- rail de desktop preservado

## Verificações especiais desta auditoria

### Anúncios

Inspecção de código em `apps/web/modules/client-area/lib/ads.ts`:

- rotação técnica: `PREMIUM_AD_ROTATION_MS_DEFAULT = 90_000`
- limites: 60_000 a 120_000
- validade comercial: `finance_campaigns.starts_at` e `ends_at`

Inspecção de `in-feed-ads.ts`: primeiro anúncio móvel após 2 listagens, depois a cada 4. Isto não é duração comercial.

As listas-fonte lidas não pedem um temporizador de 90 minutos. Esse temporizador não foi encontrado e não foi inventado. A matriz regista esta distinção nas linhas de publicidade e de controlo comercial, incluindo R0405 e R0406.

A colocação visual foi validada na sessão anterior. Esta sessão não repetiu o viewport.

### VISTO

`HousingDetailClient.tsx` chama `rememberListingViewed` depois de obter o anúncio aberto.  
`listing-view-history.ts` grava no `localStorage`, chave por `userId`, lista de ids de anúncio, máximo 200.  
A conta `vicentemakiesejb81@gmail.com` não é escrita.

Isto é histórico do browser, não registo de servidor por conta.

### Founder Center

Código: `/app/fundador` e `/app/super` são superfícies distintas. Sem sessão, o conteúdo executivo não foi visto.

### Delegações

Migração `0052` lida: grants, revogação, auditoria. Sem `expires_at`. Não houve teste autenticado de concessão ou revogação.

### Pay e ledger

Migração `0042`: intenções limitadas a `sandbox`. Não houve pagamento de teste nesta sessão.

### Disponibilidade e notas

`ActivatePropertyForm.tsx` tem «Disponível a partir de», «Nota de disponibilidade» e «Notas (opcional)». O formulário autenticado não foi reaberto.

### Segurança

Não se alterou RLS. Não se correu teste negativo autenticado. A existência de políticas no repositório não foi tratada como prova de runtime.

### Growth

Paper lido: sem implementação funcional. Não se activou nada.

### KAI

Não se atribuiu à KAI nenhuma decisão do Founder. Não houve percurso autenticado da KAI nesta sessão.

## Testes não executados

| Teste                                                     | Motivo                                       | Classificação do bloqueio         |
| --------------------------------------------------------- | -------------------------------------------- | --------------------------------- |
| Login novo                                                | palavra-passe não usada                      | BLOQUEADA POR CREDENCIAIS         |
| Home autenticada nesta sessão                             | sem sessão disponível ao agente              | BLOQUEADA POR CREDENCIAIS         |
| Founder Center com números reais                          | conta Founder não deve ser usada; sem sessão | BLOQUEADA POR CREDENCIAIS         |
| Delegar e revogar                                         | exige Founder                                | BLOQUEADA POR CREDENCIAIS         |
| Pagamento sandbox                                         | exige sessão                                 | BLOQUEADA POR CREDENCIAIS         |
| Teste negativo RLS                                        | exige várias contas                          | BLOQUEADA POR CREDENCIAIS         |
| Sino, popovers, área do prestador, formulário do parceiro | exige sessão                                 | BLOQUEADA POR CREDENCIAIS         |
| Viewports 320–1440                                        | sem browser autenticado nesta sessão         | BLOQUEADA POR CREDENCIAIS         |
| Restore drill                                             | não autorizado nesta tarefa                  | DOCUMENTADA, MAS NÃO IMPLEMENTADA |

A matriz tem 30 linhas BLOQUEADA POR CREDENCIAIS e 31 linhas IMPLEMENTADA, MAS NÃO VALIDADA. A tabela acima lista os testes de sessão que esta passagem não repetiu. Quando o código ou o ecrã foi lido e o clique não foi feito, a linha fica IMPLEMENTADA, MAS NÃO VALIDADA.

## Regressões

Não foi observada regressão de runtime no GET. A ausência de reteste de clique significa que uma regressão visual autenticada não pode ser excluída por esta sessão. O Last-Modified inalterado indica que o artefacto publicado é o mesmo da validação anterior.

## Páginas de imagem

As páginas sem camada de texto foram renderizadas e lidas. Parte 2 páginas 69–71, máxima atenção 179–180 e revisão 137–139 mostram anúncios informais de arrendamento e venda. A revisão página 126 mostra capturas do painel Superadministrador, com Utilizadores 15, Patrimónios activos 35, Inventário Beta 35 e cobranças capturadas 30 000 Kz. Nenhuma dessas páginas ficou por renderizar. As transcrições estão na matriz.

## Conclusão de QA

A Beta e a produção estão no estado de referência. A aplicação no commit `f7f7a75d` não foi republicada por esta auditoria. O QA autenticado completo da plataforma não está fechado. Só o estado HTTP e as verificações de código acima foram feitos agora. A matriz e os outros relatórios usam as mesmas contagens: 867 linhas, 8 concluídas, 31 implementadas mas não validadas, 30 bloqueadas por credenciais, 202 fora do âmbito actual.

## Passagem de feedback e TI — QA local

### A. Beta Feedback & Product Insights

- **Recomendação original:** canal «Enviar Feedback», categorias, inbox e ciclo.
- **Fonte:** pedido desta tarefa; R0495; R0496.
- **Estado anterior:** formulário e inbox parciais.
- **Estado actual:** código local alterado. Beta publicada ainda no build anterior até haver auto-deploy da branch.
- **Componentes:** formulário, topbar, ajuda pública, inbox KOCC/Admin.
- **Testes:** 29 unitários passaram. `/documentacao` local em 1366×768, 390×844 e 320×640 mostrou «Enviar Feedback» e «Entrar e enviar feedback». `/app/ajuda` pediu login.
- **Resultado:** UI pública verificada localmente. Formulário autenticado e inbox autenticada: BLOQUEADA POR CREDENCIAIS. Não se introduziu palavra-passe. Não se usou a conta Founder.
- **Pendências:** reteste autenticado; migração 0066.
- **Dependências:** sessão já aberta; autorização de migração.

### B. IT & Technology Cockpit / IT Team Management

- **Recomendação original:** cockpit de TI e gestão de equipa.
- **Fonte:** R0688 e pedido desta tarefa.
- **Estado anterior:** sem rota de TI.
- **Estado actual:** fila técnica local no Admin/KOCC. Sem papel de TI.
- **Testes:** filtro unitário. Ecrã autenticado não aberto.
- **Resultado:** BLOQUEADA POR CREDENCIAIS no ecrã ops. Cockpit completo BLOQUEADA POR AUTORIZAÇÃO de RBAC.
- **Pendências:** papel de TI, tickets, ajudantes.
- **Dependências:** Founder.

A branch `grok/final-kuteka-completion` tem auto-deploy da Beta em `render.beta.yaml`. Um push pode publicar a Beta. Isso não é validação. A produção `kutekalink.com` não é publicada por esse blueprint.
