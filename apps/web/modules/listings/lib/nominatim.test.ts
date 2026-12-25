import { describe, expect, it } from 'vitest';
import { parseNominatimResults } from './nominatim';

describe('nominatim parser', () => {
  it('keeps only verifiable coordinates returned by the service', () => {
    const rows = parseNominatimResults([
      {
        place_id: 11,
        display_name: 'Talatona, Luanda, Angola',
        lat: '-8.9167',
        lon: '13.1833',
        address: {
          state: 'Luanda',
          municipality: 'Belas',
          suburb: 'Talatona',
          road: 'Via S8',
        },
      },
      { display_name: 'sem coordenadas' },
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.latitude).toBeCloseTo(-8.9167);
    expect(rows[0]?.neighborhood).toBe('Talatona');
    expect(rows[0]?.addressLine).toBe('Via S8');
  });

  it('returns an empty list when the payload is not a result set', () => {
    expect(parseNominatimResults(null)).toEqual([]);
    expect(parseNominatimResults({ error: 'no' })).toEqual([]);
  });
});
