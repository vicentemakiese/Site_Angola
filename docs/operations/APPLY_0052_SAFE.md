# Aplicação segura da migration 0052

**Estado:** revista. **Não aplicada** neste ciclo.
**Ficheiro:** `supabase/migrations/0052_founder_delegation_ops_completion.sql`
**Seguinte, por esta ordem:** `0053` e depois `0054`. Nenhuma foi aplicada.

## Revisão

- Aditiva. Não apaga histórico, RLS de negócio nem contas.
- Super Admin perde `finance.manage` automático e **não** recebe `payments.manage`.
- Founder recebe `payments.manage`, `finance.manage`, `incidents.manage`, `rewards.configure`.
- Co-Founder continua institucional e **não** herda autoridade de pagamentos.
- Grants financeiros (`finance.manage`, `payments.manage`, `rewards.configure`) só o Owner da plataforma.
- `kuteka_pay_set_default_gateway` recusa qualquer gateway diferente de `sandbox`.
- Recompensas ficam `enabled = false`.
- Fila de email só enfileira. Entrega exige 0053 + worker.
- `review_trust_document` foi substituída; o GRANT de 0018 mantém-se. 0053 reafirma o GRANT.
- No remoto actual, testes autenticados mostraram deriva RBAC: Super Admin sem `admin.panel`; Cliente só com `platform.access`. 0053 repõe a matriz baseline sem devolver `finance.manage` ao Super nem atribuir `payments.manage`.

## Antes de aplicar

1. Confirmar o projecto Supabase **actual** (`SUPABASE_PROJECT_REF`). Não usar o ref antigo por omissão.
2. Backup / snapshot do projecto.
3. Correr `scripts/sql/PREFLIGHT_0052.sql` (só leitura).
4. Confirmar que `kuteka_pay` continua sandbox / desligado para dinheiro real.
5. Não aplicar em produção sem autorização expressa do Founder.

## Aplicar (quando autorizado)

```bash
# Definir o projecto actual. Não executar sem autorização.
export SUPABASE_PROJECT_REF=...
export SUPABASE_DB_URL=...
bash scripts/apply-ecosystem-migrations.sh
```

Ou colar 0052, 0053 e 0054 no SQL editor, por esta ordem.

Script sequencial (só com `SUPABASE_DB_URL` e autorização):

```bash
APPLY_CONFIRM=0052-0054 SUPABASE_PROJECT_REF=lhtcvnzstuqnawrfxxtd \
  SUPABASE_DB_URL=... bash scripts/apply-0052-0054-sequential.sh
```

## Depois de aplicar

1. Correr `scripts/sql/POSTCHECK_0052.sql`.
2. Super Admin deve ter `finance.read` e **não** `finance.manage`.
3. Founder / Owner deve conseguir abrir delegações e a fila de email.
4. Gateway por omissão deve permanecer `sandbox`.
5. Configurar o worker: `node scripts/process-email-outbox.mjs` com `SUPABASE_SERVICE_ROLE_KEY` e `RESEND_API_KEY` ou SMTP.

## Ordem

1. Snapshot.
2. `PREFLIGHT_0052.sql`.
3. Aplicar `0052`.
4. `POSTCHECK_0052.sql` — Super sem `finance.manage` e sem `payments.manage`.
5. `PREFLIGHT_0053_0054.sql`.
6. Aplicar `0053`.
7. `POSTCHECK_0053.sql`.
8. `PREFLIGHT_0054.sql`.
9. Aplicar `0054`.
10. `POSTCHECK_0054.sql`.

Se 0053 falhar a meio, a reparação RBAC pode já ter sido gravada. Não repetir DROP. Restaurar o snapshot e reaplicar a partir de 0052. 0054 recusa correr se a tabela ou o RPC da 0053 faltarem.

## Rollback

Não há down automático. Recuperação: restore do snapshot tirado antes de 0052. Não improvisar DROP em produção. Pay permanece sandbox.
