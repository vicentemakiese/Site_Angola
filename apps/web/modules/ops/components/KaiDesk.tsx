'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { buttonVariants } from '@kuteka/ui';
import { cn } from '@kuteka/shared';
import type { ExperienceMode } from '@/modules/shell/role-experience';
import { fetchLiveNotices } from '@/modules/shell/services/live-notices';
import type { ShellNotification } from '@/modules/shell/notifications';
import { answerKai, recallKaiAsk, rememberKaiAsk, type KaiAnswer } from '../kai-ask';
import { loadKaiReadings, type KaiSignal } from '../kai-signals';
import { submitBetaFeedback } from '@/modules/kocc/services/kocc-client';

function placeLabel(path: string, search: string): string {
  const vista = new URLSearchParams(search).get('vista');
  if (path.startsWith('/app/habitacao') && vista === 'visitas') return 'Visitas';
  if (path.startsWith('/app/habitacao') && vista === 'interesses') return 'Interesses';
  if (path.startsWith('/app/habitacao') && vista === 'residencia') return 'Residência';
  if (path.startsWith('/app/habitacao/explorar')) return 'Explorar casas';
  if (path.startsWith('/app/habitacao')) return 'Habitação';
  if (path.startsWith('/app/patrimonios/novo')) return 'Registar casa';
  if (path.startsWith('/app/patrimonios')) return 'Património';
  if (path.startsWith('/app/contratos')) return 'Contratos';
  if (path.startsWith('/app/servicos/tornar-se')) return 'Tornar-se prestador';
  if (path.startsWith('/app/servicos')) return 'Serviços';
  if (path.startsWith('/app/financeiro')) return 'Financeiro';
  if (path.startsWith('/app/mensagens')) return 'Mensagens';
  if (path.startsWith('/app/confianca')) return 'Avaliações';
  if (path.startsWith('/app/admin/utilizadores')) return 'Pessoas';
  if (path.startsWith('/app/admin')) return 'Administração';
  if (path.startsWith('/app/fundador')) return 'Founder';
  if (path.startsWith('/app/super')) return 'Super Admin';
  if (path.startsWith('/app/contabilista')) return 'Contabilista';
  if (path.startsWith('/app/agente')) return 'Agente';
  if (path.startsWith('/app/perfil')) return 'Perfil';
  if (path.startsWith('/app')) return 'Entrada';
  if (path.startsWith('/auth')) return 'Conta';
  return 'Site';
}

export function KaiDesk({ mode = 'client' }: { mode?: ExperienceMode }) {
  const pathname = usePathname() || '/';
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<KaiAnswer | null>(null);
  const [memory, setMemory] = useState<string | null>(null);
  const [bug, setBug] = useState('');
  const [bugNote, setBugNote] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<ShellNotification[]>([]);
  const [readings, setReadings] = useState<KaiSignal[]>([]);

  useEffect(() => {
    let cancelled = false;
    void fetchLiveNotices()
      .then((items) => {
        if (cancelled) return;
        const ranked = [...items].sort(
          (a, b) => Number(b.status === 'action') - Number(a.status === 'action'),
        );
        setSuggestions(ranked.slice(0, 2));
      })
      .catch(() => {
        if (!cancelled) setSuggestions([]);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname, mode]);

  useEffect(() => {
    let cancelled = false;
    void loadKaiReadings(mode)
      .then((items) => {
        if (!cancelled) setReadings(items);
      })
      .catch(() => {
        if (!cancelled) setReadings([]);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname, mode]);

  useEffect(() => {
    setSearch(window.location.search);
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.documentElement.dataset.kaiOpen = open ? 'true' : 'false';
    return () => {
      delete document.documentElement.dataset.kaiOpen;
    };
  }, [open]);

  useEffect(() => {
    const last = recallKaiAsk();
    if (last) setMemory(last.question);
  }, []);

  function ask(event: FormEvent) {
    event.preventDefault();
    const next = answerKai(question, mode);
    setAnswer(next);
    if (question.trim()) {
      rememberKaiAsk(question, next);
      setMemory(question.trim());
    }
  }

  const here = placeLabel(pathname, search);

  async function sendBug(event: FormEvent) {
    event.preventDefault();
    const text = bug.trim();
    if (text.length < 8) {
      setBugNote('Descreva a falha em uma frase.');
      return;
    }
    const result = await submitBetaFeedback({
      kind: 'bug',
      body: text,
      pagePath: `${pathname}${search}`,
    });
    setBugNote(
      result.ok ? 'Falha enviada a partir deste sítio. Não saiu da página.' : result.message,
    );
    if (result.ok) setBug('');
  }

  return (
    <div
      className="pointer-events-none fixed bottom-20 right-4 z-[80] flex flex-col items-end gap-2 md:bottom-4"
      data-kai-root="true"
      data-kai-open={open ? 'true' : 'false'}
    >
      {open ? (
        <section
          id="kai-desk"
          className="pointer-events-auto w-[min(22rem,calc(100vw-2rem))] rounded-kuteka border-2 border-amber-500 bg-amber-50 p-4 shadow-lg"
          aria-label="KAI"
        >
          <p className="text-xs font-bold uppercase tracking-wide text-amber-800">KAI · {here}</p>
          <h2 className="mt-1 text-base font-semibold text-slate-950">O que quer fazer agora?</h2>
          <p className="mt-1 text-sm text-stone-700">
            Sugiro e levo ao sítio. Não aceito, não recuso e não abro a cobrança.
          </p>
          {suggestions.length > 0 ? (
            <ul className="mt-3 flex flex-col gap-2">
              {suggestions.map((item) => (
                <li key={item.id} className="rounded-md border border-amber-200 bg-white px-3 py-2">
                  <p className="text-sm font-semibold text-slate-950">
                    {item.audience === 'Cargo' ? 'Governação. ' : 'Situação. '}
                    {item.title}
                  </p>
                  {item.body ? <p className="mt-1 text-sm text-stone-700">{item.body}</p> : null}
                  <Link
                    href={item.href}
                    className="mt-1 inline-block text-sm font-semibold text-slate-900 underline"
                  >
                    Tratar eu mesmo
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-stone-700">
              {mode === 'founder' ||
              mode === 'super_administrator' ||
              mode === 'administrator' ||
              mode === 'supervisor' ||
              mode === 'accountant'
                ? 'Nada parado que eu consiga ler. Pergunte a prioridade do cargo. Eu não decido.'
                : 'Nada parado que eu consiga ler. Não invento uma situação.'}
            </p>
          )}
          {readings.length > 0 ? (
            <ul className="mt-3 flex flex-col gap-2">
              {readings.map((item) => (
                <li
                  key={item.title}
                  className="rounded-md border border-amber-200 bg-white px-3 py-2"
                >
                  <p className="text-sm font-semibold text-slate-950">{item.title}</p>
                  <p className="mt-1 text-sm text-stone-700">{item.body}</p>
                  <Link
                    href={item.href}
                    className="mt-1 inline-block text-sm font-semibold text-slate-900 underline"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
          {memory ? (
            <p className="mt-2 text-sm text-stone-700">
              Neste aparelho, da última vez pediu: {memory}.
            </p>
          ) : null}
          <form onSubmit={ask} className="mt-3 flex flex-col gap-2">
            <label className="sr-only" htmlFor="kai-ask">
              Pedido para a KAI
            </label>
            <input
              id="kai-ask"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Exemplo: qual é a minha prioridade?"
              className="min-w-0 rounded-md border border-stone-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className={cn(buttonVariants({ variant: 'primary', size: 'sm' }), 'w-fit')}
            >
              Responder
            </button>
          </form>
          {answer ? (
            <div className="mt-3 flex flex-col gap-2">
              <p className="text-sm text-stone-800">{answer.reply}</p>
              <Link
                href={answer.href}
                className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'w-fit')}
              >
                {answer.label}
              </Link>
            </div>
          ) : null}
          <form
            onSubmit={sendBug}
            className="mt-4 flex flex-col gap-2 border-t border-amber-200 pt-3"
          >
            <p className="text-sm font-semibold text-slate-900">Isto está errado neste sítio</p>
            <textarea
              value={bug}
              onChange={(event) => setBug(event.target.value)}
              rows={2}
              placeholder="Diga o que não bate certo"
              className="rounded-md border border-stone-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'w-fit')}
            >
              Enviar falha
            </button>
            {bugNote ? <p className="text-sm text-stone-700">{bugNote}</p> : null}
          </form>
        </section>
      ) : null}
      <button
        type="button"
        className="pointer-events-auto relative flex h-14 w-14 items-center justify-center rounded-full border-2 border-amber-200 bg-amber-500 text-sm font-bold text-slate-950 shadow-lg md:h-16 md:w-16"
        style={open ? undefined : { animation: 'kai-float 2.8s ease-in-out infinite' }}
        aria-expanded={open}
        aria-controls="kai-desk"
        onClick={() => setOpen((value) => !value)}
      >
        KAI
        {suggestions.length + readings.length > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-950 px-1 text-[11px] text-white">
            {Math.min(suggestions.length + readings.length, 9)}
          </span>
        ) : null}
      </button>
      <span className="pointer-events-none rounded-full bg-slate-950/80 px-2 py-0.5 text-[11px] font-medium text-white">
        {here}
      </span>
    </div>
  );
}
