#!/usr/bin/env node
/**
 * Worker da fila notification_email_outbox.
 * Confirmação de conta e recuperação de password continuam no Supabase Auth + SMTP.
 * Este processo só entrega emails transaccionais já enfileirados.
 *
 * Env:
 *   NEXT_PUBLIC_SUPABASE_URL or SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *   RESEND_API_KEY                 (preferido)
 *   SMTP_HOST SMTP_PORT SMTP_USER SMTP_PASS
 *   EMAIL_FROM                     default: Kuteka <no-reply@kutekalink.com>
 *   EMAIL_WORKER_DRY_RUN=1         não envia
 *   EMAIL_WORKER_WATCH=1           ciclo contínuo para Render worker
 *   EMAIL_WORKER_INTERVAL_MS       default 60000
 *   EMAIL_WORKER_MAX_ATTEMPTS      default 5, aplicado na 0054
 *
 * Flags: --check (só valida env), --dry-run, --watch
 */
import tls from 'node:tls';

const supabaseUrl = (
  process.env.SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  ''
).replace(/\/$/, '');
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const from = process.env.EMAIL_FROM || 'Kuteka <no-reply@kutekalink.com>';
const dryRun = process.env.EMAIL_WORKER_DRY_RUN === '1' || process.argv.includes('--dry-run');
const checkOnly = process.argv.includes('--check');
const watch = process.env.EMAIL_WORKER_WATCH === '1' || process.argv.includes('--watch');
const intervalMs = Number(process.env.EMAIL_WORKER_INTERVAL_MS || 60000);
const limit = Number(process.env.EMAIL_WORKER_LIMIT || 20);

function deliveryMode() {
  if (process.env.RESEND_API_KEY) return 'resend';
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) return 'smtp';
  return 'missing';
}

async function rpc(name, body) {
  const res = await fetch(`${supabaseUrl}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body ?? {}),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${name} ${res.status}: ${text}`);
  return text ? JSON.parse(text) : null;
}

function headerSafe(value) {
  return String(value ?? '')
    .replace(/[\r\n]+/g, ' ')
    .trim();
}

function idempotencyKey(mail) {
  return mail.idempotency_key || `kuteka-outbox-${mail.id}`;
}

async function sendResend(mail) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey(mail),
    },
    body: JSON.stringify({
      from,
      to: [mail.to_email],
      subject: headerSafe(mail.subject),
      text: mail.body_text,
    }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`resend ${res.status}: ${text}`);
  try {
    return JSON.parse(text).id || idempotencyKey(mail);
  } catch {
    return idempotencyKey(mail);
  }
}

function smtpSend(mail) {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 465);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const fromAddr = from.includes('<') ? from.slice(from.indexOf('<') + 1, from.indexOf('>')) : from;

  return new Promise((resolve, reject) => {
    const socket = tls.connect({ host, port, servername: host }, () => {
      /* banner wait */
    });
    let buffer = '';
    const lines = [];
    const send = (cmd) => socket.write(`${cmd}\r\n`);
    const fail = (err) => {
      socket.destroy();
      reject(err);
    };

    socket.setEncoding('utf8');
    socket.on('error', fail);
    socket.on('data', (chunk) => {
      buffer += chunk;
      let idx;
      while ((idx = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, idx).replace(/\r$/, '');
        buffer = buffer.slice(idx + 1);
        lines.push(line);
        if (/^\d{3} /.test(line)) {
          const code = Number(line.slice(0, 3));
          const step = socket._step || 0;
          if (step === 0 && code === 220) {
            socket._step = 1;
            send('EHLO kutekalink.com');
          } else if (step === 1 && code === 250) {
            socket._step = 2;
            send('AUTH LOGIN');
          } else if (step === 2 && code === 334) {
            socket._step = 3;
            send(Buffer.from(user).toString('base64'));
          } else if (step === 3 && code === 334) {
            socket._step = 4;
            send(Buffer.from(pass).toString('base64'));
          } else if (step === 4 && code === 235) {
            socket._step = 5;
            send(`MAIL FROM:<${fromAddr}>`);
          } else if (step === 5 && code === 250) {
            socket._step = 6;
            send(`RCPT TO:<${mail.to_email}>`);
          } else if (step === 6 && code === 250) {
            socket._step = 7;
            send('DATA');
          } else if (step === 7 && code === 354) {
            socket._step = 8;
            send(
              `From: ${from}\r\nTo: ${mail.to_email}\r\nSubject: ${headerSafe(mail.subject)}\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n${mail.body_text}\r\n.`,
            );
          } else if (step === 8 && code === 250) {
            socket._step = 9;
            send('QUIT');
            socket.end();
            resolve(idempotencyKey(mail));
          } else if (code >= 400) {
            fail(new Error(`smtp ${line}`));
          }
        }
      }
    });
  });
}

async function deliver(mail) {
  const mode = deliveryMode();
  if (mode === 'resend') return sendResend(mail);
  if (mode === 'smtp') return smtpSend(mail);
  throw new Error('RESEND_API_KEY or SMTP credentials required');
}

function missingConfig() {
  const missing = [];
  if (!supabaseUrl) missing.push('SUPABASE_URL or NEXT_PUBLIC_SUPABASE_URL');
  if (!serviceKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');
  if (!dryRun && deliveryMode() === 'missing') {
    missing.push('RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASS');
  }
  return missing;
}

async function runOnce() {
  if (dryRun) {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/notification_email_outbox?status=eq.queued&select=id,template_code,to_email&limit=${limit}`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      },
    );
    const rows = res.ok ? await res.json() : [];
    console.log(
      `dry-run queued ${Array.isArray(rows) ? rows.length : 0}; delivery mode ${deliveryMode()}`,
    );
    return;
  }

  const mode = deliveryMode();
  const batch = (await rpc('claim_notification_email_batch', { p_limit: limit })) || [];
  console.log(`claimed ${batch.length} via ${mode}`);

  for (const mail of batch) {
    if (mail.provider_message_id) {
      await rpc('mark_notification_email_sent', {
        p_id: mail.id,
        p_provider_message_id: mail.provider_message_id,
      });
      console.log(`already delivered ${mail.id}`);
      continue;
    }
    try {
      const providerId = await deliver(mail);
      await rpc('mark_notification_email_sent', {
        p_id: mail.id,
        p_provider_message_id: providerId || idempotencyKey(mail),
      });
      console.log(`sent ${mail.id} ${mail.template_code}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await rpc('mark_notification_email_failed', { p_id: mail.id, p_error: message });
      console.error(`failed ${mail.id}: ${message}`);
    }
  }
}

async function main() {
  const missing = missingConfig();
  if (missing.length > 0) {
    console.error(`Missing: ${missing.join(', ')}`);
    console.error('Auth confirmation and password recovery stay on Supabase Auth + SMTP.');
    process.exit(2);
  }

  const mode = deliveryMode();
  if (checkOnly) {
    console.log(`worker ready; delivery mode ${mode}; watch ${watch ? 'on' : 'off'}`);
    return;
  }

  if (!watch) {
    await runOnce();
    return;
  }

  for (;;) {
    try {
      await runOnce();
    } catch (error) {
      console.error(error);
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
