# Kuteka — Lacunas restantes e decisões

**Data:** 31 de Dezembro de 2026 (hora de Luanda)  
**Aplicação publicada na Beta:** `f7f7a75df18c763fa9d890d9578c8ac1e7c5a431`  
**Ramo documental antes desta revisão:** `addb5b0a4e55ddef0629d871029b9d0bff0f963d`  
**Matriz:** 13467 linhas

## Resumo executivo

A home do Cliente no commit actual já foi validada ao vivo e **não** entra nesta lista de pendências. O que resta divide-se em quatro grupos: problemas técnicos corrigíveis com autorização existente; decisões do Founder; validação externa; e funcionalidades futuras que não devem atrasar a Beta actual.

Nada aqui autoriza publicação, merge, migração remota ou alteração de RLS.

## A. Problemas técnicos corrigíveis com autorização existente

### A1. Reteste autenticado dos fluxos que não são a home já validada

- **O que falta:** retestar, com sessão de teste, sino, KPIs, listas, prestadores, Founder Center e recusas de acesso.
- **Porquê:** esta auditoria confirmou o GET. Não repetiu cliques autenticados e não usou palavra-passe.
- **Risco:** um fluxo parcial continuar sem prova de comportamento.
- **Dependência:** sessão já aberta. A conta Founder não deve ser usada. Se for precisa palavra-passe, o teste fica BLOQUEADA POR CREDENCIAIS.
- **Quem age:** operador técnico.
- **O que se resolve tecnicamente:** reteste de leitura. Corrigir só se o reteste mostrar defeito e a correcção estiver autorizada.
- **Teste que confirma:** cada fluxo retestado mostra o comportamento pedido, ou a recusa 403 quando o papel não tem acesso.

### A2. Sino de notificações

- **O que falta:** prova de que o contador desce ao ler e persiste.
- **Porquê:** a lista relata que o número continua depois da leitura. Não foi retestado.
- **Risco:** o utilizador deixa de confiar no sino.
- **Dependência:** sessão autenticada.
- **Quem age:** técnico, depois do reteste.
- **O que se resolve tecnicamente:** corrigir persistência de leitura se o bug se confirmar.
- **Teste:** abrir notificação, recarregar, o contador só mostra não lidas.

### A3. Popovers móveis e contraste

- **O que falta:** reteste em 320, 360, 390 e 414 px e em desktop.
- **Porquê:** a lista documenta menus cortados e texto pouco visível. Não foi retestado.
- **Risco:** acções inacessíveis no telemóvel.
- **Dependência:** sessão e browser.
- **Quem age:** técnico.
- **O que se resolve tecnicamente:** corrigir o componente partilhado se o corte se repetir.
- **Teste:** abrir o menu de conta em cada largura; o menu fica dentro do ecrã.

### A4. Lentidão ao voltar após inactividade

- **O que falta:** reproduzir e medir a causa.
- **Porquê:** a lista relata lentidão. Não foi reproduzida.
- **Risco:** abandono na Beta.
- **Dependência:** sessão longa.
- **Quem age:** técnico.
- **O que se resolve tecnicamente:** só depois de medir auth, sessão, queries ou cache.
- **Teste:** deixar a sessão inactiva, voltar, e registar o tempo até a home ficar utilizável.

### A5. Bateria negativa de acesso

- **O que falta:** provar 403 quando um papel tenta dados de outro.
- **Porquê:** esconder o botão não é controlo. O código tem RLS; o teste vivo não foi feito.
- **Risco:** fuga de dados.
- **Dependência:** contas de papéis distintos. Não alterar RLS nesta fase sem autorização.
- **Quem age:** técnico, só em leitura/teste.
- **O que se resolve tecnicamente:** corrigir a política só se o teste falhar e o Founder autorizar a mudança de RLS.
- **Teste:** Cliente A não lê KYC do Cliente B; PP não lê património de outro PP; URL directa devolve recusa.

### A6. Exemplos visuais de publicação

- **O que falta:** confrontar o formulário de publicação com os anúncios das páginas de imagem.
- **Porquê:** as páginas mostram arrendamento com taxa de corretor, pagamento de 12 meses, deslocação, e uma venda com preço escrito de forma inconsistente.
- **Risco:** a ficha Kuteka continuar menos clara do que o exemplo informal, ou copiar práticas comerciais sem decisão.
- **Dependência:** sessão de Parceiro Patrimonial. Não alterar regras comerciais nesta auditoria.
- **Quem age:** técnico para o formulário; Founder para qualquer taxa ou prazo comercial.
- **O que se resolve tecnicamente:** verificar se tipologia, preço, localização e observação do parceiro existem e estão legíveis.
- **Teste que confirma:** um anúncio de teste mostra esses campos sem texto cortado.

### A7. Drill de restauro BCP/DRP

- **O que falta:** prova de restauro.
- **Porquê:** os documentos v0.9 existem; o drill continua pendente.
- **Risco:** incidente sem recuperação demonstrada.
- **Dependência:** ambiente de teste, não produção.
- **Quem age:** operações, com autorização se tocar dados reais.
- **O que se resolve tecnicamente:** ensaio documentado.
- **Teste:** restaurar uma cópia e verificar login e um anúncio.

## B. Decisões do Founder

### B1. Activar ou manter desligado o Kuteka Pay real

- **O que falta:** decisão sobre dinheiro real, custódia e comissões.
- **Porquê:** o código força sandbox. A lista exige validação BNA, PSP, advogado e contabilista.
- **Risco:** operação financeira sem enquadramento.
- **Dependência:** pareceres externos.
- **Quem decide:** Founder.
- **O que se resolve tecnicamente:** nada de dinheiro real sem essa decisão.
- **Teste:** só depois da activação autorizada, um pagamento sandbox continua a ser o único caminho até lá.

### B2. Percentagens comerciais

- **O que falta:** valores oficiais de comissão, incentivo 0,5% e incentivos ao PP.
- **Porquê:** a lista proíbe hardcode e deixa a percentagem ao Founder e ao contabilista.
- **Risco:** cobrança errada ou ilegal.
- **Dependência:** contabilista.
- **Quem decide:** Founder.
- **O que se resolve tecnicamente:** manter parâmetros configuráveis.
- **Teste:** alterar o parâmetro na UI Founder e ver o cálculo seguinte, sem retroactividade.

### B3. Assistência de procura persistente

- **O que falta:** decidir duração, canais e se o benefício comercial é Premium ou não.
- **Porquê:** a lista pede 4 meses configuráveis e proíbe Premium grátis por omissão. O motor não existe.
- **Risco:** prometer acompanhamento que a plataforma não faz.
- **Dependência:** decisão comercial e autorização de funcionalidade.
- **Quem decide:** Founder.
- **O que se resolve tecnicamente:** só depois da decisão e da Sprint.
- **Teste:** pesquisa sem resultado cria assistência com data de fim configurada.

### B4. Growth Engine

- **O que falta:** autorização da fase de implementação.
- **Porquê:** o paper diz que não há implementação funcional e que o motor está dormente.
- **Risco:** recompensas sem orçamento, fraude ou regra fiscal.
- **Dependência:** orçamento, regras e parecer.
- **Quem decide:** Founder.
- **O que se resolve tecnicamente:** não ligar pontos, referral ou campanhas de crescimento.
- **Teste:** flags de growth permanecem desligadas e a UI não oferece pontos.

### B5. Cockpit de TI e sistema de recompensa interna

- **O que falta:** decidir se entram na Beta ou no backlog.
- **Porquê:** aparecem na revisão para o Grok. A Sprint Beta actual não autoriza estrutura nova sem Sprint, objectivo e métrica.
- **Risco:** dispersão e privilégio excessivo.
- **Dependência:** autorização.
- **Quem decide:** Founder.
- **O que se resolve tecnicamente:** nada nesta fase.
- **Teste:** não aplicável até haver decisão.

### B6. Smart Availability

- **O que falta:** decidir se a disponibilidade prevista entra agora.
- **Porquê:** a revisão pede o sistema com urgência estratégica. Não há campos no código deste commit. A regra da Sprint adia feature estrutural.
- **Risco:** prometer imóvel ainda ocupado.
- **Dependência:** autorização e regras de consentimento.
- **Quem decide:** Founder.
- **O que se resolve tecnicamente:** nada até autorização.
- **Teste:** PP regista data prevista; o público não vê o imóvel como disponível já.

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
- **Dependência:** advogado angolano.
- **Quem age:** advogado, depois o Founder.
- **O que se resolve tecnicamente:** manter os textos como rascunho.
- **Teste:** parecer escrito e versão aprovada registada.

### C2. Contabilista e AGT

- **O que falta:** validar facturação, retenções, IVA, comissões e fecho mensal.
- **Porquê:** a lista diz que o programador não decide a obrigação fiscal.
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
- **Risco:** cabeçalhos incompletos; email de auth dependente do fornecedor.
- **Dependência:** acesso à conta Cloudflare/Render/Resend.
- **Quem age:** operações, com o Founder.
- **O que se resolve tecnicamente:** configuração, sem mudar a app.
- **Teste:** resposta HTTPS com os cabeçalhos documentados; um email de teste chega.

## D. Funcionalidades futuras que não devem atrasar a Beta actual

Estas capacidades estão nas listas e **não** bloqueiam a operação Beta já publicada:

- Founder OS consolidado com aprofundamento até ao dado de origem.
- Biblioteca institucional com leitura obrigatória, progresso e versões.
- Governance Center completo com actas e registo de decisões na aplicação.
- Registo ADVICE operacional.
- Government Request Register.
- Centro de compliance com estados conforme / revisão / bloqueado.
- Pesquisa global institucional.
- Tooltip de saúde por módulo.
- «Ver como utilizador» auditado.
- Acesso temporário de supervisor com expiração.
- Importação CSV em massa.
- Expansão geográfica, Board, sucessão e troca de email do Founder.
- Analytics de produto completo.
- Guia KAI operacional em todos os papéis.
- Organização física das pastas do projecto.

Para cada uma: falta o produto; a razão é que a lista as coloca como arquitectura, futuro ou activação posterior; o risco de as adiar é menor do que o de as construir sem autorização; a dependência é decisão e Sprint; quem decide é o Founder; o que se pode fazer agora é documentar o gap; o teste futuro é o fluxo real descrito na linha correspondente da matriz.

## Fora desta lista, de propósito

Não estão pendentes: logótipo institucional na home; remoção dos quatro cartões; remoção do cartão de boas-vindas; linha de novos patrimónios; remoção da explicação do anúncio; pesquisa principal; VISTO depois do detalhe; anúncios móveis no fluxo; rail de desktop.
