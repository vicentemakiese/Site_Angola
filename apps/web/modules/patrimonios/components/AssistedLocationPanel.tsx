'use client';

import { useState } from 'react';
import { Button, Input } from '@kuteka/ui';
import { interpretLocationAsk } from '@/modules/ops/kai-location';
import { OsmPickMap } from '@/modules/listings/components/OsmPickMap';
import { searchNominatim, type NominatimSuggestion } from '@/modules/listings/lib/nominatim';

export type AssistedLocationValue = {
  province: string;
  municipality: string;
  city: string;
  neighborhood: string;
  addressLine: string;
  latitude: string;
  longitude: string;
  locationExact: boolean;
  locationConfirmed: boolean;
};

type AssistedLocationPanelProps = {
  value: AssistedLocationValue;
  onChange: (next: AssistedLocationValue) => void;
};

export function AssistedLocationPanel({ value, onChange }: AssistedLocationPanelProps) {
  const [query, setQuery] = useState('');
  const [kaiReply, setKaiReply] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<NominatimSuggestion[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lat = value.latitude.trim() ? Number(value.latitude.replace(',', '.')) : null;
  const lng = value.longitude.trim() ? Number(value.longitude.replace(',', '.')) : null;
  const mapLat = lat != null && Number.isFinite(lat) ? lat : null;
  const mapLng = lng != null && Number.isFinite(lng) ? lng : null;

  function patch(partial: Partial<AssistedLocationValue>) {
    onChange({ ...value, ...partial, locationConfirmed: false });
  }

  async function askMap() {
    const hint = interpretLocationAsk(
      [query, value.addressLine, value.neighborhood, value.municipality, value.city, value.province]
        .filter(Boolean)
        .join(', '),
    );
    setKaiReply(hint.reply);
    setError(null);
    setSuggestions([]);
    if (!hint.query) return;
    setBusy(true);
    try {
      const rows = await searchNominatim(hint.query);
      setSuggestions(rows);
      if (rows.length === 0) {
        setError('O OpenStreetMap não encontrou um sítio verificável para este texto.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível consultar o mapa.');
    } finally {
      setBusy(false);
    }
  }

  function applySuggestion(row: NominatimSuggestion) {
    onChange({
      ...value,
      province: row.province || value.province,
      municipality: row.municipality || value.municipality,
      city: row.city || value.city,
      neighborhood: row.neighborhood || value.neighborhood,
      addressLine: row.addressLine || value.addressLine,
      latitude: String(row.latitude),
      longitude: String(row.longitude),
      locationConfirmed: false,
    });
  }

  return (
    <section
      className="flex flex-col gap-4 rounded-kuteka border border-amber-200 bg-amber-50/60 p-4"
      data-assisted-location="true"
    >
      <div>
        <h4 className="text-sm font-semibold text-slate-900">Localização assistida</h4>
        <p className="mt-1 text-sm text-slate-700">
          Escreva a morada, o município, a zona ou o nome do sítio. A KAI interpreta o pedido. O
          OpenStreetMap devolve sugestões. Confirme antes de guardar.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-slate-800" htmlFor="assisted-place">
          Morada, município, zona ou sítio
        </label>
        <Input
          id="assisted-place"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Exemplo: Talatona, Belas"
        />
      </div>
      <Button
        type="button"
        variant="secondary"
        className="w-fit"
        disabled={busy}
        onClick={() => void askMap()}
      >
        {busy ? 'A consultar o mapa…' : 'Pedir ajuda à KAI e ao mapa'}
      </Button>
      {kaiReply ? (
        <p
          className="rounded-md border border-amber-200 bg-white px-3 py-2 text-sm text-slate-800"
          data-kai-location-reply="true"
        >
          KAI: {kaiReply}
        </p>
      ) : null}
      {error ? <p className="text-sm text-amber-900">{error}</p> : null}
      {suggestions.length > 0 ? (
        <ul className="flex flex-col gap-2" data-location-suggestions="true">
          {suggestions.map((row) => (
            <li key={row.id}>
              <button
                type="button"
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-800"
                onClick={() => applySuggestion(row)}
              >
                {row.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <OsmPickMap
        latitude={mapLat}
        longitude={mapLng}
        onPick={(nextLat, nextLng) =>
          patch({ latitude: String(nextLat), longitude: String(nextLng) })
        }
      />
      <label className="flex items-start gap-2 text-sm text-slate-800">
        <input
          type="checkbox"
          checked={value.locationExact}
          onChange={(event) => patch({ locationExact: event.target.checked })}
        />
        <span>
          Divulgar a localização exacta. Se estiver desligado, o Cliente vê só a zona aproximada.
        </span>
      </label>
      <label className="flex items-start gap-2 text-sm text-slate-800">
        <input
          type="checkbox"
          checked={value.locationConfirmed}
          onChange={(event) => onChange({ ...value, locationConfirmed: event.target.checked })}
        />
        <span>Confirmo a localização e os campos antes de guardar ou publicar.</span>
      </label>
    </section>
  );
}
