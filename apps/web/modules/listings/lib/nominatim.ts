export type NominatimSuggestion = {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  province: string | null;
  municipality: string | null;
  city: string | null;
  neighborhood: string | null;
  addressLine: string | null;
};

type NominatimRaw = {
  place_id?: number | string;
  display_name?: string;
  lat?: string;
  lon?: string;
  address?: {
    state?: string;
    county?: string;
    city?: string;
    town?: string;
    municipality?: string;
    suburb?: string;
    neighbourhood?: string;
    road?: string;
    house_number?: string;
  };
};

export function parseNominatimResults(payload: unknown): NominatimSuggestion[] {
  if (!Array.isArray(payload)) return [];
  const suggestions: NominatimSuggestion[] = [];
  for (const item of payload as NominatimRaw[]) {
    const latitude = Number(item.lat);
    const longitude = Number(item.lon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) continue;
    if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) continue;
    const address = item.address ?? {};
    const road = [address.road, address.house_number].filter(Boolean).join(', ');
    suggestions.push({
      id: String(item.place_id ?? `${latitude},${longitude}`),
      label: item.display_name?.trim() || `${latitude}, ${longitude}`,
      latitude,
      longitude,
      province: address.state?.trim() || null,
      municipality: address.municipality?.trim() || address.county?.trim() || null,
      city: address.city?.trim() || address.town?.trim() || address.municipality?.trim() || null,
      neighborhood: address.suburb?.trim() || address.neighbourhood?.trim() || null,
      addressLine: road || item.display_name?.trim() || null,
    });
  }
  return suggestions;
}

export async function searchNominatim(query: string): Promise<NominatimSuggestion[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('limit', '5');
  url.searchParams.set('countrycodes', 'ao');
  url.searchParams.set('q', q);
  const response = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error('O OpenStreetMap não devolveu sugestões agora.');
  }
  return parseNominatimResults(await response.json());
}
