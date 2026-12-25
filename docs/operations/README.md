# Operações — Continuidade e Recuperação

Documentos fundacionais de continuidade de negócio e recuperação técnica da Kuteka. Introduzidos na **Sprint Beta 1** ([Charter](../product/SPRINT_BETA_CHARTER.md)).

| Documento                                                                    | Cobre                                                                                                 |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| [BUSINESS_CONTINUITY_PLAN_v0.9.md](./BUSINESS_CONTINUITY_PLAN_v0.9.md) (BCP) | Donos de decisão, comunicação ao utilizador, critérios de suspensão/reabertura, fornecedores críticos |
| [DISASTER_RECOVERY_PLAN_v0.9.md](./DISASTER_RECOVERY_PLAN_v0.9.md) (DRP)     | Backups, rollback de deploy, recuperação de base de dados, indisponibilidade Supabase/gateway         |
| [APPLY_0052_SAFE.md](./APPLY_0052_SAFE.md)                                   | Sequência 0052 → 0053 → 0054, preflight e postcheck                                                   |
| [RENDER_BETA.md](./RENDER_BETA.md)                                           | Serviço Render Beta separado da produção                                                              |
| [email/EMAIL_WORKER.md](./email/EMAIL_WORKER.md)                             | Worker Resend da fila transaccional                                                                   |

## Estatuto

- **Versão 0.9** — fundacional, processos mínimos apenas.
- **Não bloqueiam** a Beta Pública.
- **São obrigatórios** antes de escalar para v1.5+ (pagamentos reais em volume) — ver checklists de fecho em cada documento.

## Referências

- [SPRINT_BETA_CHARTER.md](../product/SPRINT_BETA_CHARTER.md) — governação e sequência de sprints
- [GO_LIVE_READINESS.md](../product/GO_LIVE_READINESS.md) — Bloco Zero (estado geral de prontidão)
- [KUTEKA_OPERATING_SYSTEM.md](../product/KUTEKA_OPERATING_SYSTEM.md) — operação diária, papéis, SLA
