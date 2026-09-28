'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';

type Hit = { id: string; kind: string; label: string; href: string };

export function PlatformSearch() {
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const term = query.trim().replace(/[%_,]/g, '');
    if (term.length < 2) {
      setHits([]);
      setNote('Escreva pelo menos duas letras.');
      return;
    }
    setBusy(true);
    setNote(null);
    const like = `%${term}%`;
    const client = createBrowserClient();
    const [homes, contracts, people] = await Promise.all([
      client
        .from('properties')
        .select('id, title, code')
        .is('deleted_at', null)
        .ilike('title', like)
        .limit(5),
      client
        .from('property_contracts')
        .select('id, code, title')
        .is('deleted_at', null)
        .ilike('code', like)
        .limit(5),
      client
        .from('profiles')
        .select('id, display_name')
        .is('deleted_at', null)
        .ilike('display_name', like)
        .limit(5),
    ]);
    const next: Hit[] = [];
    for (const row of homes.data ?? []) {
      next.push({
        id: `h-${row.id}`,
        kind: 'Casa',
        label: `${row.title ?? 'Imóvel'}${row.code ? ` · ${row.code}` : ''}`,
        href: `/app/habitacao/detalhe?id=${row.id}`,
      });
    }
    for (const row of contracts.data ?? []) {
      next.push({
        id: `c-${row.id}`,
        kind: 'Contrato',
        label: `${row.code ?? 'Contrato'}${row.title ? ` · ${row.title}` : ''}`,
        href: `/app/contratos/detalhe?id=${row.id}`,
      });
    }
    if (!people.error) {
      for (const row of people.data ?? []) {
        next.push({
          id: `p-${row.id}`,
          kind: 'Pessoa',
          label: row.display_name || 'Sem nome',
          href: '/app/admin/utilizadores',
        });
      }
    }
    setHits(next);
    const blocked = [
      homes.error && 'casas',
      contracts.error && 'contratos',
      people.error && 'pessoas',
    ].filter(Boolean);
    setNote(
      next.length === 0
        ? blocked.length
          ? `Nada visível. Sem leitura de ${blocked.join(', ')} nesta conta.`
          : 'Nada com esse nome nas casas, contratos ou pessoas visíveis.'
        : null,
    );
    setBusy(false);
  }

  return (
    <section className="kuteka-detail-panel p-4" aria-label="Pesquisa">
      <form onSubmit={onSubmit} className="flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="platform-search">
          Procurar casa, contrato ou pessoa
        </label>
        <input
          id="platform-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Procurar casa, contrato ou pessoa"
          className="min-w-0 flex-1 rounded-md border border-stone-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="w-fit rounded-md bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
        >
          {busy ? 'A procurar…' : 'Procurar'}
        </button>
      </form>
      {note ? <p className="mt-2 text-sm text-slate-600">{note}</p> : null}
      {hits.length > 0 ? (
        <ul className="mt-2 flex flex-col gap-1">
          {hits.map((hit) => (
            <li key={hit.id}>
              <Link href={hit.href} className="text-sm font-semibold text-brand-700 underline">
                {hit.kind}: {hit.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
