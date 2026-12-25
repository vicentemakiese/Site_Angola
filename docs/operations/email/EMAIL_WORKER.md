# Worker transaccional

Confirmação de conta e recuperação de password ficam no Supabase Auth + SMTP Resend. Este worker só entrega `notification_email_outbox`.

## Variáveis

| Variável                                        | Uso                                 |
| ----------------------------------------------- | ----------------------------------- |
| `SUPABASE_URL` ou `NEXT_PUBLIC_SUPABASE_URL`    | Projecto actual                     |
| `SUPABASE_SERVICE_ROLE_KEY`                     | Só no worker. Nunca no browser      |
| `RESEND_API_KEY`                                | Preferido. Header `Idempotency-Key` |
| `SMTP_HOST` `SMTP_PORT` `SMTP_USER` `SMTP_PASS` | Alternativa se não houver API key   |
| `EMAIL_FROM`                                    | `Kuteka <no-reply@kutekalink.com>`  |
| `EMAIL_WORKER_DRY_RUN=1`                        | Lista a fila sem enviar             |
| `EMAIL_WORKER_LIMIT`                            | Máximo 50 por lote                  |

## Comando

```bash
node scripts/process-email-outbox.mjs --check
node scripts/process-email-outbox.mjs --dry-run
node scripts/process-email-outbox.mjs
node scripts/process-email-outbox.mjs --watch
```

`--check` só valida variáveis. Não reclama a fila e não envia.
`--watch` corre em ciclo (`EMAIL_WORKER_INTERVAL_MS`, default 60s) para o worker Render.

Requer migrations `0052`, `0053` e `0054` aplicadas.

## Entrega

- Cada linha recebe `idempotency_key` estável (`kuteka-outbox-<id>`).
- Resend usa essa chave para não duplicar o mesmo pedido.
- Se `provider_message_id` existir, o lote marca `sent` e não volta a enviar.
- Falha com tentativas restantes fica `failed` e volta à fila após 2–60 minutos.
- Após 5 tentativas permanece `failed`.
- Assuntos com quebras de linha são limpos antes do envio.
