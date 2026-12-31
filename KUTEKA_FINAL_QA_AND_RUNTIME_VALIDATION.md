# Kuteka — QA final e validação em runtime

**Data:** 31 de Dezembro de 2026, cerca das 09:00 (hora de Luanda, UTC+1)  
**Commit:** `f7f7a75df18c763fa9d890d9578c8ac1e7c5a431`

## Resumo executivo

O runtime foi reconfirmado por GET. A Beta responde com Last-Modified `Thu, 31 Dec 2026 07:10:02 UTC` (08:10 Luanda). A produção responde com Last-Modified `Wed, 30 Dec 2026 20:31:39 UTC` (21:31 Luanda, 30 Dez). `main` continua em `450894f2`. A PR 84 continua aberta e não fundida.

Esta sessão **não** repetiu o percurso autenticado de clique. Não havia sessão assinada disponível para este agente e não foi introduzida palavra-passe. Os testes que exigem palavra-passe ficam **BLOQUEADA POR CREDENCIAIS**.

As alterações da home já validadas ao vivo no mesmo commit, com o mesmo Last-Modified, não são reabertas e não são listadas como pendentes.

## GET fresco

| Pedido                                          | HTTP | Last-Modified                 | Nota                                              |
| ----------------------------------------------- | ---- | ----------------------------- | ------------------------------------------------- |
| `https://kuteka-beta.onrender.com/`             | 200  | Thu, 31 Dec 2026 07:10:02 UTC | 08:10 Luanda                                      |
| `https://kuteka-beta.onrender.com/health.json`  | 200  | Thu, 31 Dec 2026 07:10:02 UTC | `status: ok`, modo static                         |
| `https://kuteka-beta.onrender.com/app`          | 200  | Thu, 31 Dec 2026 07:10:01 UTC | casca HTML; não prova a home autenticada          |
| `https://kuteka-beta.onrender.com/app/fundador` | 200  | Thu, 31 Dec 2026 07:10:01 UTC | casca HTML; sem sessão não prova o Founder Center |
| `https://kutekalink.com/`                       | 200  | Wed, 30 Dec 2026 20:31:39 UTC | 21:31 Luanda, 30 Dez                              |
| `https://kutekalink.com/health.json`            | 200  | Wed, 30 Dec 2026 20:31:39 UTC | produção inalterada                               |

O HTML público da landing mostra a mensagem de Beta. Isso não distingue a home do Cliente.

## Git e PR

| Referência                                                 | SHA ou estado                              |
| ---------------------------------------------------------- | ------------------------------------------ |
| `origin/grok/final-kuteka-completion` antes dos relatórios | `f7f7a75df18c763fa9d890d9578c8ac1e7c5a431` |
| `origin/main`                                              | `450894f25e6692ca8889a1519927de127fd5da57` |
| PR 84                                                      | aberta, não fundida, head `f7f7a75d`       |

Os relatórios desta auditoria são um commit documental posterior. Não alteram a aplicação publicada. A Beta viva continua a servir o build de `f7f7a75d` até uma publicação autorizada.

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

Inspeção de código em `apps/web/modules/client-area/lib/ads.ts`:

- rotação técnica: `PREMIUM_AD_ROTATION_MS_DEFAULT = 90_000`
- limites: 60_000 a 120_000
- validade comercial: `finance_campaigns.starts_at` e `ends_at`

Inspeção de `in-feed-ads.ts`: primeiro anúncio móvel após 2 listagens, depois a cada 4. O comentário diz que isto não é duração comercial.

As listas-fonte lidas **não** pedem um temporizador de 90 minutos. Esse temporizador **não** foi encontrado e **não** foi inventado.

A colocação visual foi validada na sessão anterior. Esta sessão não repetiu o viewport.

### VISTO

`HousingDetailClient.tsx` chama `rememberListingViewed` depois de obter o anúncio aberto.  
`listing-view-history.ts` grava no `localStorage`, chave por `userId`, lista de ids de anúncio, máximo 200.  
A conta `vicentemakiesejb81@gmail.com` não é escrita.

Isto é histórico do browser, não registo de servidor por conta.

### Founder Center

Código: `/app/fundador` e `/app/super` são superfícies distintas. O GET de `/app/fundador` devolve 200 da casca estática. Sem sessão, o conteúdo executivo não foi visto.

### Delegações

Migração `0052` lida: grants, revogação, auditoria, grants financeiros só Owner. Sem `expires_at`. Não houve teste autenticado de concessão ou revogação.

### Pay e ledger

Migração `0042`: intenções limitadas a `sandbox`. Holds documentados mantêm Pay real desligado. Não houve pagamento de teste nesta sessão.

### Segurança

Não se alterou RLS. Não se correu teste negativo autenticado. A existência de políticas no repositório não foi tratada como prova de runtime.

### Growth

Paper lido: sem implementação funcional. Não se activou nada.

### KAI

Código de insights e pré-análise identificado. Não se atribuiu à KAI nenhuma decisão do Founder. Não houve percurso autenticado da KAI nesta sessão.

## Testes não executados

| Teste                            | Motivo                                       | Classificação do bloqueio         |
| -------------------------------- | -------------------------------------------- | --------------------------------- |
| Login novo                       | palavra-passe não usada                      | BLOQUEADA POR CREDENCIAIS         |
| Home autenticada nesta sessão    | sem sessão disponível ao agente              | BLOQUEADA POR CREDENCIAIS         |
| Founder Center com números reais | conta Founder não deve ser usada; sem sessão | BLOQUEADA POR CREDENCIAIS         |
| Delegar e revogar                | exige Founder                                | BLOQUEADA POR CREDENCIAIS         |
| Pagamento sandbox                | exige sessão                                 | BLOQUEADA POR CREDENCIAIS         |
| Teste negativo RLS               | exige várias contas                          | BLOQUEADA POR CREDENCIAIS         |
| Viewports 320–1440               | sem browser autenticado nesta sessão         | não validado agora                |
| Restore drill                    | não autorizado nesta tarefa                  | DOCUMENTADA, MAS NÃO IMPLEMENTADA |

## Regressões

Não foi observada regressão de runtime no GET. A ausência de reteste de clique significa que uma regressão visual autenticada **não pode ser excluída** por esta sessão. O Last-Modified inalterado indica que o artefacto publicado é o mesmo da validação anterior.

## Conclusão de QA

A Beta e a produção estão no estado de referência. A aplicação no commit `f7f7a75d` não foi republicada por esta auditoria. O QA autenticado completo da plataforma **não** está fechado. Só o estado HTTP e as verificações de código acima foram feitos agora.
