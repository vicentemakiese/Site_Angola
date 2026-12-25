# Founder delegation, payments and ops completion (0052)

**Branch:** `grok/final-kuteka-completion`
**Migration:** `supabase/migrations/0052_founder_delegation_ops_completion.sql`
**Production:** not deployed by this change.

## What this migration adds

- Reversible per-user permission grants with audit events.
- Role revoke RPC (`founder_revoke_role`).
- Super Admin no longer inherits `finance.manage`.
- `payments.manage` required to toggle Kuteka Pay or change the default gateway.
- Lodging property types: hotel, motel, lodging, condominium.
- Operational incident register.
- Configurable reward programs that stay disabled.
- Transactional email outbox and templates (enqueue only).
- Incident create and trust review enqueue outbox rows when the user email exists.
- Confiança submit can attach private files to `identity-documents`.
- Founder Center shows Via A commission params read-only.
- Partner hub `/app/parceiro` links existing patrimónios, planos and contratos.
- Explore can switch to a map view using existing coordinates.

## What stays blocked

- Real money movement and custody.
- Invented commission or reward percentages.
- Board / succession.
- AGT scraping.
- Automatic email delivery until an SMTP worker is configured on top of the existing Resend/Supabase Auth mailer.

## Apply

Do not apply remotely until the Founder authorizes it. Follow `docs/operations/APPLY_0052_SAFE.md`.
Then apply `0053` and run `node scripts/process-email-outbox.mjs` with Resend or SMTP credentials.
Do not enable live Pay adapters.
