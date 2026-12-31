# Autorização necessária — migração 0066

**Estado:** escrita no repositório. **Não aplicada remotamente.**  
**Ficheiro:** `supabase/migrations/0066_beta_feedback_insights_screenshots.sql`

Esta migração **não** deve correr sem autorização explícita do Founder, porque:

1. Altera o check de `beta_feedback.kind` e `beta_feedback.status`.
2. Recria RPCs `kocc_submit_beta_feedback` e `kocc_update_beta_feedback_status`.
3. Cria bucket privado e políticas RLS em `storage.objects`.
4. Acrescenta `screenshot_path` e `assignee_id`. A atribuição **não** concede permissões novas.

## O que a live aceita hoje, sem 0066

- kinds: `feedback`, `bug`, `avaliacao`, `reclamacao`
- statuses: `received`, `em_analise`, `classificado`, `em_desenvolvimento`, `resolvido`, `duplicado`, `nao_reproduzivel`
- `page_context` sem screenshot
- SELECT: `finance.manage` ou `admin.panel` (Founder via `user_has_founder_or_permission`)

## O que continua bloqueado mesmo depois de 0066, sem RBAC novo

- Papel de Técnico de TI
- Ajudantes com acesso geral
- Restringir o supervisor, que já tem `admin.panel`
- Qualquer alargamento de `admin.panel` ou `finance.manage`

Não aplicar esta migração nesta tarefa.
