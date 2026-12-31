# Kuteka — Lacunas restantes e decisões

**Data:** 31 de Dezembro de 2026 (hora de Luanda)  
**Aplicação publicada na Beta:** `f7f7a75df18c763fa9d890d9578c8ac1e7c5a431`  
**Ramo documental antes desta revisão:** `1c4c3bb7c0a1f744349cbe5bd1fedefd3ed48533`  
**Matriz:** 867 linhas

## Resumo executivo

A home do Cliente no commit actual já foi validada ao vivo e não entra nesta lista de pendências. O que resta divide-se em quatro grupos: problemas técnicos corrigíveis com autorização existente; decisões do Founder; validação externa; e funcionalidades futuras que não devem atrasar a Beta actual.

A matriz tem 150 linhas NÃO IMPLEMENTADA e 264 linhas PARCIALMENTE IMPLEMENTADA. Cada uma nomeia o ficheiro, a rota, a migração ou o comportamento em falta verificado nessa linha. As lacunas abaixo agrupam essas faltas. Cada lacuna indica o que falta, a razão, o risco, a dependência, quem age, o que se resolve tecnicamente e o teste que confirma a correcção. As 31 linhas IMPLEMENTADA, MAS NÃO VALIDADA têm código ou ecrã e ainda não têm reteste ao vivo. FORA DO ÂMBITO ACTUAL ficou em 202 linhas, só para método, estratégia pura, ou evolução adiada pela própria fonte. R0019 continua PARCIALMENTE IMPLEMENTADA: ProviderAdsClient.tsx e ads.ts não bloqueiam relógios, perfumes, telemóveis, carros, comida nem apostas.

Nada aqui autoriza publicação, merge, migração remota ou alteração de RLS.

## Passagem de implementação — Feedback e TI

### A. Beta Feedback & Product Insights

- Recomendação original: canal Enviar Feedback, categorias, captura, inbox e ciclo.
- Fonte: pedido desta tarefa; R0495; R0496.
- Estado anterior: canal parcial.
- Estado actual: UI local avançada; persistência live limitada ao schema 0046.
- Componentes existentes: beta_feedback, KOCC, Admin.
- Componentes criados ou alterados: formulário, inbox, filtros, 0066 local.
- Testes: unitários e página pública local.
- Resultado: PARCIALMENTE IMPLEMENTADA.
- Pendências: autorização de 0066; reteste autenticado.
- Dependências: migração; credenciais de sessão já aberta.

### B. IT & Technology Cockpit / IT Team Management

- Recomendação original: cockpit de TI.
- Fonte: R0688; pedido desta tarefa.
- Estado anterior: sem rota de TI.
- Estado actual: fila técnica ops; sem papel de TI.
- Componentes: ItRoutingPanel.tsx.
- Testes: filtro unitário.
- Resultado: cockpit completo bloqueado por autorização RBAC.
- Pendências: papel de TI, tickets, ajudantes.
- Dependências: Founder.

## A. Problemas técnicos corrigíveis com autorização existente

### A1. Reteste autenticado dos fluxos que não são a home já validada

- **O que falta:** retestar, com sessão de teste, sino, popovers, área do prestador, patrimónios do parceiro, reconciliação e recusas de acesso.
- **Porquê:** esta auditoria confirmou o GET e leu o código. Não repetiu cliques autenticados e não usou palavra-passe. A matriz classifica 31 linhas como IMPLEMENTADA, MAS NÃO VALIDADA e 30 linhas como BLOQUEADA POR CREDENCIAIS.
- **Risco:** um fluxo parcial continuar sem prova de comportamento.
- **Dependência:** sessão já aberta. A conta Founder não deve ser usada. Se for precisa palavra-passe, o teste fica BLOQUEADA POR CREDENCIAIS.
- **Quem age:** operador técnico.
- **O que se resolve tecnicamente:** reteste de leitura. Corrigir só se o reteste mostrar defeito e a correcção estiver autorizada.
- **Teste que confirma:** cada fluxo retestado mostra o comportamento pedido, ou a recusa quando o papel não tem acesso.

### A2. Sino de notificações

- **O que falta:** prova de que o contador desce ao ler e persiste depois de recarregar.
- **Porquê:** `TopbarActions.tsx` tem filtros unread/archived e `markAllRead`. A migração `0056` acrescenta `archived_at`. O comportamento ao vivo não foi retestado.
- **Risco:** o utilizador deixa de confiar no sino.
- **Dependência:** sessão autenticada.
- **Quem age:** técnico, depois do reteste.
- **O que se resolve tecnicamente:** corrigir persistência de leitura se o defeito se confirmar.
- **Teste:** abrir notificação, recarregar, o contador só mostra não lidas.

### A3. Popovers móveis

- **O que falta:** reteste em 320, 360, 390 e 414 px.
- **Porquê:** `ViewportPopover.tsx` existe para os painéis do cabeçalho. A lista relata menus cortados. Não foi retestado.
- **Risco:** acções inacessíveis no telemóvel.
- **Dependência:** sessão e browser.
- **Quem age:** técnico.
- **O que se resolve tecnicamente:** corrigir o componente partilhado se o corte se repetir.
- **Teste:** abrir mensagens, sino e menu de conta em cada largura; o painel fica dentro do ecrã.

### A4. Observação do Parceiro Patrimonial

- **O que falta:** um local mínimo para a observação do Parceiro Patrimonial, e a confirmação de que o campo actual cumpre o pedido.
- **Porquê:** `ActivatePropertyForm.tsx` grava `notes`, rotulado «Notas (opcional)». Não há campo com o nome observação do Parceiro Patrimonial. O formulário autenticado não foi reaberto.
- **Risco:** a publicação continuar sem o local pedido pelo Founder.
- **Dependência:** sessão de Parceiro Patrimonial.
- **Quem age:** técnico, depois do reteste.
- **O que se resolve tecnicamente:** confirmar o campo Notas ou acrescentar o rótulo pedido, se a correcção estiver autorizada.
- **Teste:** a ficha de publicação mostra o local de observação e grava o texto.

### A5. Campos de disponibilidade prevista

- **O que falta:** reteste autenticado de `expected_available_on` e `availability_note`, e a etapa «Confirmar disponibilidade».
- **Porquê:** os campos existem no formulário e nas leituras de habitação. O painel «Planeamento de Disponibilidade» e a confirmação final do PP não estão completos. O reteste ao vivo não foi feito.
- **Risco:** mostrar como disponível um imóvel ainda ocupado, ou esconder uma data que o parceiro já pode registar.
- **Dependência:** sessão de parceiro.
- **Quem age:** técnico para o reteste dos campos. A pré-alocação completa fica na decisão do Founder.
- **O que se resolve tecnicamente:** retestar gravação e leitura da data e da nota.
- **Teste:** o PP grava «Disponível a partir de»; a lista do parceiro mostra essa data; o público não trata o imóvel como disponível já.

### A6. Bateria negativa de acesso

- **O que falta:** provar a recusa quando um papel tenta dados de outro.
- **Porquê:** esconder o botão não é controlo. O código tem RLS; o teste vivo não foi feito.
- **Risco:** fuga de dados.
- **Dependência:** contas de papéis distintos. Não alterar RLS nesta fase sem autorização.
- **Quem age:** técnico, só em leitura e teste.
- **O que se resolve tecnicamente:** corrigir a política só se o teste falhar e o Founder autorizar a mudança de RLS.
- **Teste:** Cliente A não lê KYC do Cliente B; PP não lê património de outro PP; URL directa devolve recusa.

### A7. Exemplos visuais de publicação

- **O que falta:** confrontar o formulário de publicação com os anúncios das páginas de imagem.
- **Porquê:** as páginas mostram arrendamento com taxa de corretor, pagamento de 12 meses, deslocação, e uma venda com preço escrito de forma inconsistente.
- **Risco:** a ficha Kuteka continuar menos clara do que o exemplo informal, ou copiar práticas comerciais sem decisão.
- **Dependência:** sessão de Parceiro Patrimonial. Não alterar regras comerciais nesta auditoria.
- **Quem age:** técnico para o formulário; Founder para qualquer taxa ou prazo comercial.
- **O que se resolve tecnicamente:** verificar se tipologia, preço, localização e observação existem e estão legíveis.
- **Teste que confirma:** um anúncio de teste mostra esses campos sem texto cortado.

### A8. Anexo de captura no feedback

- **O que falta:** anexar captura de ecrã no feedback, com acesso só a utilizadores autorizados.
- **Porquê:** o sanitizer continua a recusar blob no `page_context`. A UI mostra o campo desactivado. A migração local `0066` prepara bucket privado e `screenshot_path`, mas não foi aplicada.
- **Risco:** o suporte recebe o relato sem a imagem do defeito.
- **Dependência:** autorização de migração e de RLS de storage.
- **Quem age:** técnico, depois da autorização.
- **O que se resolve tecnicamente:** aplicar `0066` só depois de autorização; nunca gravar a imagem no feed público.
- **Teste:** o autor anexa a captura; um utilizador sem autorização não a abre.

### A9. Drill de restauro BCP/DRP

- **O que falta:** prova de restauro.
- **Porquê:** os documentos v0.9 existem; o drill continua pendente.
- **Risco:** incidente sem recuperação demonstrada.
- **Dependência:** ambiente de teste, não produção.
- **Quem age:** operações, com autorização se tocar dados reais.
- **O que se resolve tecnicamente:** ensaio documentado.
- **Teste:** restaurar uma cópia e verificar login e um anúncio.

### A10. Ciclo de lead do agente

- **O que falta:** Lead ID, processo, chat oficial, histórico, visitas, propostas, contratos e resultado ligados ao mesmo ciclo, e a resposta a quantos clientes do agente chegaram a contrato.
- **Porquê:** a migração `0048` só atribui `property_interests.assigned_agent_id`. R0035 está PARCIALMENTE IMPLEMENTADA.
- **Risco:** o agente desvia o cliente e a empresa não mede a conversão.
- **Dependência:** autorização do Founder para o ciclo completo. A atribuição mínima já existe.
- **Quem age:** técnico, depois da autorização do ciclo; Founder para a regra comercial.
- **O que se resolve tecnicamente:** o reteste da atribuição existente pode avançar com sessão. O Lead ID e o relatório de conversão esperam autorização.
- **Teste que confirma:** um interesse atribuído mostra Lead ID, o percurso até ao contrato, e o Founder lê quantos clientes desse agente chegaram a contrato.

### A11. Distinção entre duração comercial e rotação técnica

- **O que falta:** um painel em que o Founder configure a duração comercial da campanha, distinto da rotação técnica.
- **Porquê:** `finance_campaigns.starts_at` e `ends_at` são a validade comercial. `PREMIUM_AD_ROTATION_MS_DEFAULT = 90_000` é a rotação técnica. R0405 e R0406 estão PARCIALMENTE IMPLEMENTADA. Não há temporizador de 90 minutos.
- **Risco:** tratar 90 segundos como duração da campanha, ou inventar um prazo que o código não tem.
- **Dependência:** sessão Founder para o reteste. Preço e duração oficial dependem do Founder.
- **Quem age:** técnico para o reteste; Founder para o painel comercial.
- **O que se resolve tecnicamente:** retestar leitura de `starts_at` e `ends_at`. O painel completo espera autorização.
- **Teste que confirma:** uma campanha fora de `starts_at`/`ends_at` não aparece; a rotação do anúncio continua cerca de 90 segundos.

## B. Decisões do Founder

### B1. Activar ou manter desligado o Kuteka Pay real

- **O que falta:** decisão sobre dinheiro real, custódia e comissões.
- **Porquê:** a migração `0042` força sandbox. A lista exige validação BNA, PSP, advogado e contabilista.
- **Risco:** operação financeira sem enquadramento.
- **Dependência:** pareceres externos.
- **Quem decide:** Founder.
- **O que se resolve tecnicamente:** nada de dinheiro real sem essa decisão.
- **Teste:** até lá, um pagamento sandbox continua a ser o único caminho.

### B2. Percentagens comerciais

- **O que falta:** valores oficiais de comissão, incentivo 0,5% e incentivos ao PP.
- **Porquê:** a lista proíbe hardcode. `platform_commission_params` e `CommissionParamsPanel.tsx` existem; a escrita fica no Founder. A UI não foi retestada.
- **Risco:** cobrança errada.
- **Dependência:** contabilista.
- **Quem decide:** Founder.
- **O que se resolve tecnicamente:** manter parâmetros configuráveis.
- **Teste:** alterar o parâmetro na UI Founder e ver o cálculo seguinte, sem retroactividade.

### B3. Assistência de procura persistente

- **O que falta:** decidir duração, canais e se o benefício é Premium ou não. R0264 pede três níveis: Standard, Premium e Persistent Search Assistance. R0719 pede período não hardcoded, configuração do Founder em Feature Management, histórico, auditoria, verificações cumulativas e assistência sem estatuto Premium.
- **Porquê:** a lista pede 4 meses configuráveis. O motor não existe. `/app/encontrar-casa` é pesquisa prioritária em sandbox. `FeatureFlagsPanel.tsx` só liga ou desliga flags. `AssistedLocationPanel.tsx` não é essa assistência. R0264 está PARCIALMENTE IMPLEMENTADA. R0719, R0265 e R0255 estão NÃO IMPLEMENTADA.
- **Risco:** prometer acompanhamento que a plataforma não faz.
- **Dependência:** decisão comercial e autorização de funcionalidade.
- **Quem decide:** Founder.
- **O que se resolve tecnicamente:** só depois da decisão e da Sprint.
- **Teste:** pesquisa sem resultado cria assistência com data de fim configurada.

### B4. Growth Engine e recompensa interna

- **O que falta:** autorização da fase Growth, e a revisão da ideia de cotação e recompensa dos colaboradores.
- **Porquê:** o paper diz que não há implementação funcional. A revisão pede apresentar a ideia de recompensa interna antes de implementar.
- **Risco:** recompensas sem orçamento, fraude ou regra fiscal.
- **Dependência:** orçamento, regras e parecer.
- **Quem decide:** Founder.
- **O que se resolve tecnicamente:** não ligar pontos, referral ou percentagem salarial.
- **Teste:** flags de growth permanecem desligadas e a UI não oferece pontos nem recompensa interna.

### B5. Cockpit de TI

- **O que falta:** cockpit completo, papel de Técnico de TI, tickets próprios, equipa e ajudantes.
- **Porquê:** a passagem actual só acrescentou a fila de problemas técnicos na inbox ops já autorizada. Não criou papel de TI nem rota nova.
- **Risco:** privilégio excessivo se o papel for inventado sem RBAC.
- **Dependência:** autorização RBAC/RLS. Supervisor já tem `admin.panel`; restringir a inbox exige autorização de RLS.
- **Quem decide:** Founder.
- **O que se resolve tecnicamente:** manter a fila técnica no acesso ops existente. Não criar Super Admin disfarçado.
- **Teste:** um problema técnico aparece na fila ops; um ajudante sem grant não ganha acesso geral.

### B6. Smart Availability completa

- **O que falta:** decidir se a pré-alocação, os alertas ao PP e a cadeia de mudança entram agora.
- **Porquê:** os campos `expected_available_on` e `availability_note` já existem. O motor completo pedido na revisão não existe. A frase «A sua próxima casa pode já estar na Kuteka» também não está na aplicação.
- **Risco:** prometer imóvel ainda ocupado, ou deixar a data prevista sem acompanhamento.
- **Dependência:** autorização e regras de consentimento.
- **Quem decide:** Founder.
- **O que se resolve tecnicamente:** o reteste dos campos existentes pode avançar; o motor novo espera decisão.
- **Teste:** PP confirma a previsão; o público não vê o imóvel como disponível já; a cadeia de mudança só aparece depois de autorizada.

### B7. Expiração automática de delegações

- **O que falta:** decidir o modelo de fim de grant.
- **Porquê:** `0052` revoga manualmente e não tem `expires_at`. A lista pede expiração automática.
- **Risco:** permissão temporária fica permanente.
- **Dependência:** autorização para alterar o modelo de permissões.
- **Quem decide:** Founder.
- **O que se resolve tecnicamente:** só com autorização, porque mexe em RBAC.
- **Teste:** grant com fim deixa de autorizar depois da data, e a auditoria guarda o histórico.

### B8. Protocolo de autonomia da revisão

- **O que falta:** confirmar se o protocolo «no máximo 3 blocos» substitui o protocolo Cursor anterior.
- **Porquê:** a revisão é posterior e mais específica para o Grok.
- **Risco:** autorizações a mais ou a menos.
- **Dependência:** nenhuma técnica.
- **Quem decide:** Founder.
- **O que se resolve tecnicamente:** nada.
- **Teste:** o Founder confirma por escrito o protocolo vigente.

### B10. Distinguir cargo, função, responsabilidade, autoridade, permissão e delegação

- **O que falta:** um modelo que separe os seis conceitos pedidos em R0053.
- **Porquê:** há `public.roles`, `MODE_LENS` e `user_permission_grants`. O grant acrescenta um `permission_code` e não cria função, responsabilidade ou autoridade próprias. R0053 está PARCIALMENTE IMPLEMENTADA.
- **Risco:** tratar papel, permissão e delegação como a mesma coisa.
- **Dependência:** autorização. Esta auditoria não alterou RLS.
- **Quem decide:** Founder.
- **O que se resolve tecnicamente:** nada de modelo novo sem autorização.
- **Teste:** um grant mostra permissão sem mudar o cargo, e a auditoria distingue delegação de papel.

### B11. Pedidos informais sensíveis

- **O que falta:** um processo institucional que impeça o administrador de executar em silêncio um pedido recebido por telefone, WhatsApp, email pessoal ou influência.
- **Porquê:** R0162 está NÃO IMPLEMENTADA. `AuditCenterPanel.tsx` lista eventos e não faz esse encaminhamento.
- **Risco:** suspensão, dados ou pagamentos alterados fora do processo.
- **Dependência:** autorização do Founder.
- **Quem decide:** Founder.
- **O que se resolve tecnicamente:** nada de processo novo sem autorização.
- **Teste:** um pedido sensível informal fica registado e não é executado sem o processo institucional.

### B9. Produção

- **O que falta:** decisão de publicar `main` / `kutekalink.com`.
- **Porquê:** a produção continua no build de 30 Dez 2026 20:31:39 UTC. A PR 84 está aberta.
- **Risco:** publicar sem o Founder.
- **Dependência:** revisão da PR.
- **Quem decide:** Founder.
- **O que se resolve tecnicamente:** não publicar nesta auditoria.
- **Teste:** depois de uma publicação autorizada, Last-Modified e commit da produção coincidem com o commit aprovado.

## C. Validação externa

### C1. Advogado

- **O que falta:** revisão de termos, privacidade, contratos, KYC, Pay e pedidos de autoridade.
- **Porquê:** os packs existem como rascunho. A lista proíbe apresentar rascunho como aprovado.
- **Risco:** texto jurídico incorrecto em produção.
- **Dependência:** advogado.
- **Quem age:** advogado, depois o Founder.
- **O que se resolve tecnicamente:** manter os textos como rascunho.
- **Teste:** parecer escrito e versão aprovada registada.

### C2. Contabilista e AGT

- **O que falta:** validar facturação, retenções, IVA, comissões e fecho mensal.
- **Porquê:** `AccountantCockpitClient.tsx` declara que não calcula imposto, não paga a AGT e que o fecho não trava o mês.
- **Risco:** factura ou imposto incorrectos.
- **Dependência:** contabilista.
- **Quem age:** contabilista.
- **O que se resolve tecnicamente:** não activar AGT live.
- **Teste:** checklist fiscal assinado e, só depois, um documento de teste no ambiente autorizado.

### C3. Banco, PSP e BNA

- **O que falta:** modelo de custódia e integração autorizada.
- **Porquê:** Pay não é automaticamente banco.
- **Risco:** custódia indevida.
- **Dependência:** instituições.
- **Quem age:** Founder com esses terceiros.
- **O que se resolve tecnicamente:** sandbox permanece o único modo.
- **Teste:** contrato PSP e reconciliação de um pagamento de teste autorizado.

### C4. Cloudflare e email

- **O que falta:** cabeçalhos de edge e worker de email, se o Founder os quiser activos.
- **Porquê:** auditorias anteriores deixaram isto fora do código da app.
- **Risco:** cabeçalhos incompletos; email de autenticação dependente do fornecedor.
- **Dependência:** acesso à conta Cloudflare, Render ou Resend.
- **Quem age:** operações, com o Founder.
- **O que se resolve tecnicamente:** configuração, sem mudar a app.
- **Teste:** resposta HTTPS com os cabeçalhos documentados; um email de teste chega.

## D. Funcionalidades futuras que não devem atrasar a Beta actual

Estas capacidades estão nas listas e não bloqueiam a operação Beta já publicada:

- Founder Center consolidado com aprofundamento até ao dado de origem.
- Biblioteca institucional com leitura obrigatória, progresso e versões.
- Governance Center completo com actas e registo de decisões na aplicação.
- Registo ADVICE operacional.
- Government Request Register.
- Centro de compliance com estados conforme, revisão e bloqueado.
- Pesquisa global institucional.
- «Ver como utilizador» auditado. `ProcessContinuityClient.tsx` declara que a função não está ligada.
- Acesso temporário de supervisor com expiração.
- Aviso da KAI aos supervisores quando houver publicação indesejada.
- Alteração institucional do email do Founder, com `user_id` preservado.
- Board, sucessão e expansão geográfica.
- Analytics de produto completo.
- Guia KAI operacional em todos os papéis.

Para cada uma: falta o produto; a razão é que a lista as coloca como arquitectura, futuro ou activação posterior; o risco de as adiar é menor do que o de as construir sem autorização; a dependência é decisão e Sprint; quem decide é o Founder; o que se pode fazer agora é documentar o gap; o teste futuro é o fluxo real descrito na linha correspondente da matriz.

## Fora desta lista, de propósito

Não estão pendentes: logótipo institucional na home; remoção dos quatro cartões; remoção do cartão de boas-vindas; linha de novos patrimónios; remoção da explicação do anúncio; pesquisa principal; VISTO depois do detalhe; anúncios móveis no fluxo; rail de desktop.
