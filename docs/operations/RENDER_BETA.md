# Render Beta — serviço separado da produção

Produção continua em `render.yaml`: serviço `kutekalink`, branch `main`,
domínios `kutekalink.com` e `www.kutekalink.com`. Não alterar esse ficheiro
para publicar a Beta.

Blueprint Beta: [`render.beta.yaml`](../../render.beta.yaml).

## Serviços a criar (novos)

| Serviço             | Tipo   | Branch                         |
| ------------------- | ------ | ------------------------------ |
| `kuteka-beta`       | static | `grok/final-kuteka-completion` |
| `kuteka-beta-email` | worker | `grok/final-kuteka-completion` |

Não ligar `kutekalink.com` nem `www.kutekalink.com` a estes serviços.

## Site `kuteka-beta`

- **Build:** `corepack enable && corepack prepare pnpm@10.33.3 --activate && pnpm install --frozen-lockfile && USE_PREBUILT_STATIC=0 bash scripts/build-for-render.sh`
- **Publish:** `dist`
- **Start:** não aplicável (static)
- `USE_PREBUILT_STATIC=0` força rebuild da branch. Sem isto, o build copia o snapshot antigo em `prebuilt/web-out`.

### Variáveis do site

| Variável                        | Valor / origem                                      |
| ------------------------------- | --------------------------------------------------- |
| `NODE_VERSION`                  | `22`                                                |
| `USE_PREBUILT_STATIC`           | `0`                                                 |
| `NEXT_PUBLIC_APP_URL`           | URL pública do serviço Beta                         |
| `NEXT_PUBLIC_ENABLE_DEV_TOOLS`  | `false`                                             |
| `NEXT_PUBLIC_SUPABASE_URL`      | `https://lhtcvnzstuqnawrfxxtd.supabase.co`          |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Dashboard Render. Chave pública do projecto actual. |

Não colocar `SUPABASE_SERVICE_ROLE_KEY` nem `RESEND_API_KEY` no site estático.

## Worker `kuteka-beta-email`

- **Build:** `echo "email worker uses repository scripts"`
- **Start:** `node scripts/process-email-outbox.mjs --watch`
- Arrancar só depois de `0052`, `0053` e `0054` aplicadas.

### Variáveis do worker

| Variável                                        | Valor / origem                             |
| ----------------------------------------------- | ------------------------------------------ |
| `NODE_VERSION`                                  | `22`                                       |
| `SUPABASE_URL`                                  | `https://lhtcvnzstuqnawrfxxtd.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY`                     | Dashboard Render. Nunca no browser.        |
| `RESEND_API_KEY`                                | Dashboard Render. Preferido.               |
| `SMTP_HOST` `SMTP_PORT` `SMTP_USER` `SMTP_PASS` | Só se não houver API key                   |
| `EMAIL_FROM`                                    | `Kuteka <no-reply@kutekalink.com>`         |
| `EMAIL_WORKER_WATCH`                            | `1`                                        |
| `EMAIL_WORKER_INTERVAL_MS`                      | `60000`                                    |
| `EMAIL_WORKER_LIMIT`                            | `20`                                       |

Confirmação de conta e recuperação de password continuam no Supabase Auth.

## Criação manual no Render

1. New Static Site → repo `vicentemakiese/Site_Angola` → branch `grok/final-kuteka-completion`.
2. Colar o build command e `dist` acima.
3. Definir as variáveis do site. Actualizar `NEXT_PUBLIC_APP_URL` para o URL real.
4. New Background Worker → mesma branch → start command do worker.
5. Definir as variáveis secretas do worker.
6. Não alterar o serviço `kutekalink`.
