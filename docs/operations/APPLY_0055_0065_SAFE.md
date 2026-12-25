# Aplicação segura das migrations 0055–0065

**Estado:** revistas. **Não aplicadas** neste ciclo.
**Branch:** `grok/final-kuteka-completion`
**Pré-requisito:** 0052, 0053 e 0054 já aplicadas, por esta ordem.
**Projecto:** só `lhtcvnzstuqnawrfxxtd`. Não usar `vhqwitbrpqaiutjbundo`.

Estas migrations recuperam SQL de Setembro que nunca entrou em `main`.
Os números 0052–0059 da branch antiga foram renumerados para 0055–0065
para não substituir as migrations de Dezembro.

## Ordem

1. `0055_accountant_role.sql`
2. `0056_notification_states.sql`
3. `0057_provider_registration.sql`
4. `0058_demo_showcase_publications.sql`
5. `0059_feedback_ack_and_visit_request.sql`
6. `0060_revoke_operational_task.sql`
7. `0061_operational_task_end.sql`
8. `0062_opening_settings.sql`
9. `0063_growth_without_rewrite.sql`
10. `0064_company_provider_kinds.sql`
11. `0065_supervisor_agent_team.sql`

Não aplicar 0055–0065 antes de 0052. A 0062 chama `user_can_manage_payments`
e `user_can_operate_finance`, criadas em 0052.

## Revisão

- Sem `DROP TABLE`, sem `TRUNCATE`, sem apagar contas ou histórico.
- 0056 acrescenta `archived_at`. Não apaga notificações.
- 0058 altera `property_is_publicly_visible`: a 0042 excluía imóveis demo;
  a 0058 passa a mostrá-los como demonstração. `retire_demo_publication`
  só arquiva linhas `is_demo`.
- 0060 retira um papel operacional de `user_roles`. Não toca no Owner.
- 0062 insere flags de abertura. `payments_open` nasce fechado.
  `kuteka_pay` e `payments_open` só mudam com `payments.manage`.
  A política de escrita das flags de 0020 não é alargada.
- 0064 substitui o check de categoria de prestadores. Não apaga linhas.
- 0065 cria `supervisor_agents` e restringe o supervisor à sua equipa.
- Nenhum trigger novo.

## Antes de aplicar

1. Snapshot do projecto actual.
2. Autorização expressa do Founder.
3. Correr `scripts/sql/PREFLIGHT_0052.sql` e confirmar 0052–0054.
4. Correr `scripts/sql/PREFLIGHT_0055_0065.sql` (só leitura).
5. Confirmar que `kuteka_pay` continua sandbox e `payments_open` fechado.
6. Não aplicar em produção sem essa autorização.

## Aplicar, só quando autorizado

Colar cada ficheiro no SQL editor, um de cada vez, pela ordem acima.
Parar se o preflight mostrar função ou tabela em falta.

Não há script automático neste ciclo. A aplicação remota fica bloqueada
até autorização.

## Depois de aplicar

1. Correr `scripts/sql/POSTCHECK_0055_0065.sql` (só leitura).
2. Confirmar que `set_feature_flag` ainda exige `payments.manage` para
   `kuteka_pay` e `payments_open`.
3. Confirmar que a política de escrita das flags continua a de 0020.
4. Confirmar que `payments_open` está `false`.

## Recuperação se a aplicação falhar

1. Parar. Não avançar para o ficheiro seguinte.
2. Guardar o erro e o postcheck parcial.
3. Restaurar o snapshot se uma função ou política ficou a meio.
4. Não repor 0052–0054 com os números antigos de Setembro.
5. 0065 `create policy supervisor_agents_select` não é idempotente:
   se a política já existir, não a voltar a criar.
6. A interface recuperada funciona sem estas migrations; algumas gravações
   só passam a persistir depois da aplicação autorizada.
